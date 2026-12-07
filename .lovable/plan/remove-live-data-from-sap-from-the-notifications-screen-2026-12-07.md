# Remove "Live data from SAP" from the Notifications screen

Under the "Notifications" title, the line will change from
"Live data from SAP — 942 notifications loaded" to "942 notifications loaded".

- The loading and error messages stay the same.
- Nothing else changes: count cards, filters, table, actions and SAP loading.

## Technical
In `src/pages/Notifications.tsx`, line 269 of the PageHeader description: drop the `Live data from SAP — ` prefix from the template string.
