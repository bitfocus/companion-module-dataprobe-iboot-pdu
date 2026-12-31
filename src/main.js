import { InstanceBase } from '@companion-module/base'
import { getActions } from './actions.js'
import { groupChoices, sequenceChoices } from './choices.js'
import { getConfigFields } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { IbootPdu } from './pdu.js'
import { getPresets } from './presets.js'
import { UpgradeScripts } from './upgrades.js'
import { getVariables } from './variables.js'

export { UpgradeScripts }

export default class IbootPduInstance extends InstanceBase {
	/** @type {IbootPdu | undefined} */
	device
	#definitionsKey

	async init(config, _isFirstInit, secrets) {
		await this.configUpdated(config, secrets)
	}

	async configUpdated(config, secrets) {
		await this.destroy()
		this.device = new IbootPdu(
			{
				host: config.host,
				username: config.username,
				password: secrets?.password,
				interval: config.interval ?? 0,
			},
			{
				onStatus: (status, message) => this.updateStatus(status, message),
				onChange: () => this.#update(),
				onLog: (level, message) => this.log(level, message),
			},
		)
		this.#update()
	}

	async destroy() {
		this.device?.destroy()
		this.device = undefined
	}

	getConfigFields() {
		return getConfigFields()
	}

	#update() {
		const { device, label } = this
		const { definitions, values } = getVariables(device)

		// The state arrives every few seconds, but outlets, groups and sequences rarely change
		const key = JSON.stringify([label, definitions, groupChoices(device), sequenceChoices(device)])
		if (key !== this.#definitionsKey) {
			this.#definitionsKey = key
			this.setVariableDefinitions(definitions)
			this.setActionDefinitions(getActions(this))
			this.setFeedbackDefinitions(getFeedbacks(this))
			const { structure, presets } = getPresets(device, label)
			this.setPresetDefinitions(structure, presets)
		}
		this.setVariableValues(values)
		this.checkFeedbacks('outletStatus')
	}
}
