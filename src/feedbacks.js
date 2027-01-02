import { combineRgb } from '@companion-module/base'
import { dropdown, outletChoices } from './choices.js'

export const ACTIVE_STYLE = { color: combineRgb(255, 255, 255), bgcolor: combineRgb(255, 0, 0) }

export function getFeedbacks(instance) {
	return {
		outletStatus: {
			type: 'boolean',
			name: 'Outlet Status',
			description: 'Active while the outlet is in the selected state',
			defaultStyle: ACTIVE_STYLE,
			options: [
				dropdown('outlet', 'Outlet', outletChoices(instance.device)),
				dropdown('option', 'State', [
					{ id: 'On', label: 'On' },
					{ id: 'Off', label: 'Off' },
				]),
			],
			callback: ({ options }) => instance.device?.outlets[Number(options.outlet) - 1]?.outletState === options.option,
		},
	}
}
