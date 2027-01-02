# Dataprobe iBoot-PDU

Controls the outlets of a Dataprobe iBoot-PDU.

## Configuration

- **Address**: the IP address or hostname of the PDU.
- **Username** and **Password**: the login for the web page of the PDU.
- **Update interval**: how often to ask the PDU for its state. 0 turns this off.

## Actions

- Turn an outlet, or all outlets, on or off
- Cycle an outlet
- Turn a group on or off, or cycle it
- Run a sequence

Groups and sequences can be chosen once the module is logged in.

## Feedbacks

- Outlet is on or off

## Variables

- Device name, family, model, firmware version and number of outlets
- Name and state of each outlet
- Names of groups and sequences
