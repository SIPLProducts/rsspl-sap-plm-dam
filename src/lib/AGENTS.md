# Notification row schemas
- Notification array presentation and Add share `notificationArraySchema`; recover missing columns from mappings/live/Create fields without extending the active write template. Only template-supported fields are writable and usable rows can be added, preventing silent value loss.

# Notification header field placement
- Header grouping, hidden-field filtering and section order live in `notificationFieldGroups`; screens render fields only through it.
- Any field the screen shows is sent as the screen shows it, so a saved template sample can never be submitted for a box the user left empty.