import { InstanceStatus } from '@companion-module/base'

const REQUEST_TIMEOUT = 5000
const RETRY_DELAY = 10_000
const DEFAULT_OUTLETS = 8
// The web page of the PDU puts this in front of the password
const PASSWORD_PREFIX = 'QcjEK7b7Sy'

class LoginError extends Error {}

/** Uses the same requests as the web page of the PDU */
export class IbootPdu {
	info = {}
	/** @type {{ outletName: string, outletState: string }[]} */
	outlets = []
	groups = []
	sequences = []
	#options
	#events
	#cookie
	#timer
	#abort = new AbortController()

	/**
	 * @param {{ host: string, username: string, password: string, interval: number }} options
	 * @param {{ onStatus: Function, onChange: Function, onLog: Function }} events
	 */
	constructor(options, events) {
		this.#options = options
		this.#events = events
		if (!options.host) {
			events.onStatus(InstanceStatus.BadConfig, 'Enter the address of the PDU')
			return
		}
		events.onStatus(InstanceStatus.Connecting)
		void this.#update()
	}

	get outletCount() {
		return Number(this.info.deviceNumOutlets) || DEFAULT_OUTLETS
	}

	destroy() {
		this.#abort.abort()
		clearTimeout(this.#timer)
	}

	/** @param {'On' | 'Off' | 'Cycle'} state */
	async controlOutlet(outlet, state) {
		const sent = await this.#control({
			action: 'local-outlet-control',
			'outlet-mask': 2 ** (outlet - 1),
			'outlet-control': state,
		})
		if (!sent || state === 'Cycle' || !this.outlets[outlet - 1]) return
		this.outlets[outlet - 1].outletState = state
		this.#events.onChange()
	}

	async controlAllOutlets(state) {
		await Promise.all(Array.from({ length: this.outletCount }, (_, i) => this.controlOutlet(i + 1, state)))
	}

	async controlGroup(group, state) {
		await this.#control({ action: 'group-outlet-control', 'outlet-control': state, 'group-id': group })
	}

	async runSequence(sequence) {
		await this.#control({ action: 'sequence-run', 'sequence-id': sequence, 'sequence-mode': 'run' })
	}

	async #control(values) {
		if (!this.#cookie) {
			this.#events.onLog('warn', 'Not logged in to the PDU, so the command was not sent')
			return false
		}
		try {
			await this.#post('dashboard.php', new URLSearchParams({ ...values, readData: 'false' }))
			return !this.#abort.signal.aborted
		} catch (err) {
			if (!this.#abort.signal.aborted) this.#events.onLog('error', `Command failed: ${describe(err)}`)
			return false
		}
	}

	async #update() {
		let delay = this.#options.interval
		try {
			let data = this.#cookie ? await this.#getData() : undefined
			// Without data the session has ended
			if (!data?.deviceOutlets) {
				await this.#login()
				data = await this.#getData()
			}
			if (this.#abort.signal.aborted) return
			if (!data?.deviceOutlets) throw new LoginError('The PDU did not accept the username and password')
			this.outlets = Object.values(data.deviceOutlets).filter((outlet) => outlet?.id)
			if (data.groups) this.groups = Object.values(data.groups).filter((group) => group?.groupID)
			if (data.sequences) this.sequences = Object.values(data.sequences).filter((sequence) => sequence?.sequenceID)
			this.#events.onStatus(InstanceStatus.Ok)
			this.#events.onChange()
		} catch (err) {
			if (this.#abort.signal.aborted) return
			this.#cookie = undefined
			delay = Math.max(delay, RETRY_DELAY)
			const status = err instanceof LoginError ? InstanceStatus.AuthenticationFailure : InstanceStatus.ConnectionFailure
			this.#events.onStatus(status, describe(err))
		}
		if (delay > 0) this.#timer = setTimeout(() => void this.#update(), delay)
	}

	async #login() {
		const { username, password } = this.#options
		this.#cookie = undefined
		const { response, data } = await this.#post(
			'user-login.php',
			new URLSearchParams({
				action: 'login-submit',
				'user-name': username ?? '',
				'user-password': Buffer.from(`${PASSWORD_PREFIX}${password ?? ''}`).toString('base64'),
				'remember-me': 'false',
			}),
		)
		this.#cookie = response.headers
			.getSetCookie()
			.map((cookie) => cookie.match(/PHPSESSID=([^;]+)/)?.[1])
			.findLast(Boolean)
		if (!this.#cookie) throw new LoginError('The PDU did not start a session')
		if (data?.deviceConf) this.info = data.deviceConf
	}

	async #getData() {
		return (await this.#post('get-all-data.php', '{}')).data
	}

	async #post(page, body) {
		const response = await fetch(`http://${this.#options.host}/php/${page}`, {
			method: 'POST',
			headers: {
				...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}),
				...(this.#cookie ? { Cookie: `PHPSESSID=${this.#cookie}` } : {}),
			},
			body,
			signal: AbortSignal.any([this.#abort.signal, AbortSignal.timeout(REQUEST_TIMEOUT)]),
		})
		const text = await response.text()
		if (!response.ok) throw new Error(`HTTP ${response.status}`)
		let data
		try {
			data = JSON.parse(text)
		} catch {
			// Commands aren't answered with JSON
		}
		return { response, data }
	}
}

const describe = (err) =>
	err.name === 'TimeoutError' ? 'The PDU does not answer' : (err.cause?.message ?? err.message)
