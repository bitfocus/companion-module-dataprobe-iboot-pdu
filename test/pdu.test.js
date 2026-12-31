import assert from 'node:assert/strict'
import { once } from 'node:events'
import http from 'node:http'
import { test } from 'node:test'
import { IbootPdu } from '../src/pdu.js'
import { UpgradeScripts } from '../src/upgrades.js'

const DATA = {
	deviceOutlets: { 0: { id: 1, outletName: 'Amp', outletState: 'On' }, count: 1 },
	groups: { 0: { groupID: 'g1', groupName: 'Rack' } },
	sequences: {},
}

/** Accepts only the last session that was started */
async function startPdu(t) {
	const pdu = { session: 0, requests: [] }
	const server = http.createServer(async (request, response) => {
		const body = (await request.toArray()).join('')
		const page = request.url.replace('/php/', '')
		pdu.requests.push(`${page} ${body}`)
		if (page === 'user-login.php') {
			const password = Buffer.from(new URLSearchParams(body).get('user-password'), 'base64').toString()
			const accepted = password === 'QcjEK7b7Sysecret'
			response.setHeader('Set-Cookie', [`PHPSESSID=${accepted ? ++pdu.session : 'none'}; path=/`, 'other=1'])
			response.end(accepted ? JSON.stringify({ deviceConf: { deviceNumOutlets: '1' } }) : '{}')
			return
		}
		const loggedIn = request.headers.cookie === `PHPSESSID=${pdu.session}`
		response.end(loggedIn && page === 'get-all-data.php' ? JSON.stringify(DATA) : '{}')
	})
	await once(server.listen(0, '127.0.0.1'), 'listening')
	t.after(() => server.close())
	pdu.host = `127.0.0.1:${server.address().port}`
	return pdu
}

function connect(t, options) {
	const { promise, resolve } = Promise.withResolvers()
	const seen = []
	const device = new IbootPdu(
		{ username: 'admin', password: 'secret', interval: 0, ...options },
		{
			onStatus: (status) => {
				seen.push(status)
				if (status !== 'connecting') resolve(status)
			},
			onChange: () => {},
			onLog: () => {},
		},
	)
	t.after(() => device.destroy())
	return { device, settled: promise, seen }
}

test('logs in, reads the state and controls outlets', async (t) => {
	const pdu = await startPdu(t)
	const { device, settled } = connect(t, { host: pdu.host })
	assert.equal(await settled, 'ok')
	assert.equal(device.outletCount, 1)
	assert.deepEqual(device.groups, [{ groupID: 'g1', groupName: 'Rack' }])
	await device.controlOutlet(1, 'Off')
	assert.equal(
		pdu.requests.at(-1),
		'dashboard.php action=local-outlet-control&outlet-mask=1&outlet-control=Off&readData=false',
	)
	assert.equal(device.outlets[0].outletState, 'Off')
})

test('logs in again when the session has ended', async (t) => {
	const pdu = await startPdu(t)
	const { settled, seen } = connect(t, { host: pdu.host, interval: 20 })
	await settled
	pdu.session = 100
	while (pdu.session < 101 || !pdu.requests.at(-1).startsWith('get-all')) await new Promise((r) => setTimeout(r, 5))
	assert.deepEqual([...new Set(seen)], ['connecting', 'ok'])
})

test('reports a wrong password', async (t) => {
	const pdu = await startPdu(t)
	assert.equal(await connect(t, { host: pdu.host, password: 'wrong' }).settled, 'authentication_failure')
})

test('the password moves to the secrets and the interval becomes a number', () => {
	const config = { host: 'pdu', username: 'admin', password: 'pw', interval: '5000' }
	const result = UpgradeScripts[0]({}, { config, secrets: null })
	assert.deepEqual(result.updatedConfig, { host: 'pdu', username: 'admin', interval: 5000 })
	assert.deepEqual(result.updatedSecrets, { password: 'pw' })
})
