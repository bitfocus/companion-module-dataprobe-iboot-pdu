export function getVariables({ info, outletCount, outlets, groups, sequences }) {
	const definitions = {
		device_name: { name: 'Device Name' },
		device_family: { name: 'Device Family' },
		device_outlets: { name: 'Device Outlets' },
		firmware_version: { name: 'Firmware Version' },
		model_name: { name: 'Model Name' },
	}
	const values = {
		device_name: info.deviceName,
		device_family: info.deviceFamily,
		device_outlets: info.deviceNumOutlets,
		firmware_version: info.firmwareVersion,
		model_name: info.modelName,
	}
	for (let i = 1; i <= outletCount; i++) {
		definitions[`outlet_${i}_name`] = { name: `Outlet ${i} Name` }
		definitions[`outlet_${i}_state`] = { name: `Outlet ${i} State` }
		values[`outlet_${i}_name`] = outlets[i - 1]?.outletName
		values[`outlet_${i}_state`] = outlets[i - 1]?.outletState
	}
	groups.forEach(({ groupName }, i) => {
		definitions[`group_${i + 1}_name`] = { name: `Group ${i + 1} Name` }
		values[`group_${i + 1}_name`] = groupName
	})
	sequences.forEach(({ sequenceName }, i) => {
		definitions[`sequence_${i + 1}_name`] = { name: `Sequence ${i + 1} Name` }
		values[`sequence_${i + 1}_name`] = sequenceName
	})
	return { definitions, values }
}
