import { dropdown, groupChoices, outletChoices, sequenceChoices } from './choices.js'

export function getActions(instance) {
	const outlet = dropdown('outlet', 'Outlet', outletChoices(instance.device))
	const group = dropdown('group', 'Group', groupChoices(instance.device))
	const sequence = dropdown('sequence', 'Sequence', sequenceChoices(instance.device))
	const outletAction = (name, state) => ({
		name,
		options: [outlet],
		callback: ({ options }) => instance.device?.controlOutlet(Number(options.outlet), state),
	})
	const allAction = (name, state) => ({
		name,
		options: [],
		callback: () => instance.device?.controlAllOutlets(state),
	})
	const groupAction = (name, state) => ({
		name,
		options: [group],
		callback: ({ options }) => instance.device?.controlGroup(options.group, state),
	})

	return {
		outletOn: outletAction('Turn Outlet On', 'On'),
		outletOff: outletAction('Turn Outlet Off', 'Off'),
		outletCycle: outletAction('Cycle Outlet', 'Cycle'),
		outletOnAll: allAction('Turn All Outlets On', 'On'),
		outletOffAll: allAction('Turn All Outlets Off', 'Off'),
		groupOn: groupAction('Turn Group On', 'On'),
		groupOff: groupAction('Turn Group Off', 'Off'),
		groupCycle: groupAction('Cycle Group', 'Cycle'),
		sequence: {
			name: 'Run Sequence',
			options: [sequence],
			callback: ({ options }) => instance.device?.runSequence(options.sequence),
		},
	}
}
