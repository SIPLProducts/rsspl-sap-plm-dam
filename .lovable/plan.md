# Fix: Breakdown Duration Unit stays empty

## What's happening (confirmed in the code)
- The downtime calculation works: SAP returns `DOWNTIME` and `UNIT` (e.g. `H`), and the app stores both. You can see "Unit: H" under Breakdown Duration.
- The grey "Breakdown Duration Unit" box is a placeholder only. It shows when the Create Notification API card has no unit field, and it is hard-wired to an empty value. Nothing is connected to it, so SAP's `UNIT` never reaches it.

## Fix
1. Fill the Breakdown Duration Unit box with the unit SAP returns from the downtime calculation (e.g. `H`). It stays read-only.
2. If the Create/Change API card includes a unit field (for example `MAUEH`, `DOWNTIME_UNIT`, `UNIT`), that real field gets SAP's unit, so it is sent with Create/Change like other values. If the card has no such field, nothing new is added to the request.
3. In Edit/Display, if the saved SAP notification already has a unit value, the box shows it until a new calculation replaces it.
4. Remove the small "Unit: H" line under Breakdown Duration so the unit isn't shown twice. Loading and error messages stay.

## Unchanged
Downtime calculation trigger, Breakdown Duration value, Save/Create payload shape when no unit field is configured, other fields, buttons and popups.

## Technical details
- `NotificationWorkspace.tsx`: add optional `durationUnit` prop; the `referenceField('Breakdown Duration Unit')` placeholder renders that value. Add aliases `maueh`, `downtimeunit`, `unit` so a configured unit field is rendered instead of the placeholder.
- `CreateNotification.tsx`: pass `downtimeInfo.unit` (or the saved unit from `apiFieldValues`) to the workspace; on a successful calculation also write `result.unit` into an existing unit key in `apiFieldValues` (case-insensitive match), never creating a new key.
- Tests: workspace shows the passed unit in the placeholder; calculation writes unit only into an existing configured key.
