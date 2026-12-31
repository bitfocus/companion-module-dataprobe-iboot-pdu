export const outletChoices = (device) =>
	Array.from({ length: device.outletCount }, (_, i) => ({ id: i + 1, label: `Outlet ${i + 1}` }))

export const groupChoices = (device) =>
	device.groups.map(({ groupID, groupName }) => ({ id: groupID, label: groupName }))

export const sequenceChoices = (device) =>
	device.sequences
		.filter(({ sequenceEnabled }) => sequenceEnabled === true)
		.map(({ sequenceID, sequenceName }) => ({ id: sequenceID, label: sequenceName }))

export const dropdown = (id, label, choices) => ({
	type: 'dropdown',
	id,
	label,
	default: choices[0]?.id ?? '',
	choices,
})
