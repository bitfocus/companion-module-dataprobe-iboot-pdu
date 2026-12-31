import { combineRgb } from '@companion-module/base'
import { groupChoices, outletChoices, sequenceChoices } from './choices.js'
import { ACTIVE_STYLE } from './feedbacks.js'

export function getPresets(device, label) {
	const presets = {}
	const preset = (id, name, text, actionId, options = {}, feedbacks = []) => {
		presets[id] = {
			type: 'simple',
			name,
			style: { text, size: 14, color: combineRgb(255, 255, 255), bgcolor: combineRgb(0, 0, 0) },
			steps: [{ down: [{ actionId, options }], up: [] }],
			feedbacks,
		}
		return id
	}
	const outletPreset = (outlet, name, state, activeState) =>
		preset(
			`outlet${state}_${outlet}`,
			`${name} ${outlet}`,
			`OUTLET ${state.toUpperCase()}\\n${outlet}`,
			`outlet${state}`,
			{ outlet },
			[{ feedbackId: 'outletStatus', options: { outlet, option: activeState }, style: ACTIVE_STYLE }],
		)
	const groupPreset = ({ id, label: name }, i, state) =>
		preset(
			`group${state}_${i + 1}`,
			`${name}: ${state}`,
			`$(${label}:group_${i + 1}_name)\\n${state.toUpperCase()}`,
			`group${state}`,
			{ group: id },
		)

	const structure = [
		{
			id: 'outlets',
			name: 'Outlet Control',
			definitions: [
				...outletChoices(device).flatMap(({ id }) => [
					outletPreset(id, 'Turn On', 'On', 'On'),
					outletPreset(id, 'Turn Off', 'Off', 'Off'),
					outletPreset(id, 'Cycle', 'Cycle', 'On'),
				]),
				preset('allOn', 'Turn All On', 'ALL OUTLETS\\nON', 'outletOnAll'),
				preset('allOff', 'Turn All Off', 'ALL OUTLETS\\nOFF', 'outletOffAll'),
			],
		},
		{
			id: 'groups',
			name: 'Group Control',
			definitions: groupChoices(device).flatMap((group, i) =>
				['On', 'Off', 'Cycle'].map((state) => groupPreset(group, i, state)),
			),
		},
		{
			id: 'sequences',
			name: 'Sequence Control',
			definitions: sequenceChoices(device).map(({ id, label: name }) => {
				// Variables also count the sequences that are turned off
				const number = device.sequences.findIndex(({ sequenceID }) => sequenceID === id) + 1
				return preset(`sequence_${number}`, `Run ${name}`, `$(${label}:sequence_${number}_name)\\nRUN`, 'sequence', {
					sequence: id,
				})
			}),
		},
	]
	return { structure: structure.filter(({ definitions }) => definitions.length), presets }
}
