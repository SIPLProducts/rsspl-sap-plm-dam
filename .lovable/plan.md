# Breakdown Duration Unit F4 value help (Notification screen)

## What changes
- The **Breakdown Duration Unit** box on Create and Edit Notification becomes a dropdown, filled from the `units` list returned by the existing "F4s for Functional location" API card (`/dam/f4_help/f4help`).
- Options show "code - text" (e.g. "10 - D", "H - H", "JHR - YR", "MIN - MIN"); selecting one stores the code (e.g. `H`).
- The SAP downtime calculation still fills the unit automatically (e.g. "H"); the user can change it afterwards.
- A saved unit not in the list is kept as an option in Edit. Display stays read-only.
- Loading / error text under the box; if the list can't load, the box behaves as today.

## What stays the same
- If the Create/Change API settings include a unit field (MAUEH / DOWNTIME_UNIT), the selected code is sent there, exactly as the downtime-calculated unit is today. If they don't, nothing new is added to the SAP request (the selection is shown on screen only).
- No new API card; Effect F4, downtime and priority logic untouched.

## Technical details
- Load `fetchFunctionalLocationF4Options('units')` once in `CreateNotification.tsx` (same pattern as Effect).
- Dynamic MAUEH/DOWNTIME_UNIT field: render a Select bound to `apiFieldValues[key]`.
- Fallback reference box in `NotificationWorkspace.tsx`: accept optional `unitOptions` + `onDurationUnitChange` props and render a Select, keeping current readOnly Input when no options; local screen state only.
- Test: normalizer returns `{value:'10', text:'D'}`, `{value:'JHR', text:'YR'}` from the given response.
