export function getConfigFields() {
	return [
		{ type: 'textinput', id: 'host', label: 'Address of the PDU', width: 6, minLength: 1 },
		{ type: 'textinput', id: 'username', label: 'Username', width: 6, default: 'admin' },
		{ type: 'secret-text', id: 'password', label: 'Password', width: 6, default: 'admin' },
		{
			type: 'number',
			id: 'interval',
			label: 'Update interval (ms)',
			description: 'How often to ask the PDU for its state. 0 turns this off.',
			width: 6,
			default: 5000,
			min: 0,
			max: 3600000,
		},
	]
}
