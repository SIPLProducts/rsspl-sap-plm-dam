# Fix: Edit Notification not loading data from SAP

When opening a notification in Change/Edit mode, the form stays empty. Two confirmed causes in `src/pages/CreateNotification.tsx`.

## Cause 1 — SAP config not loaded yet

`findSapNotificationRow` calls `findActiveConfig('Get Notifications', 'GET')` synchronously (line 195). On a direct open or hard refresh of `/notifications/:number/edit`, the cloud-stored API configs, SAP systems and middleware settings have not been fetched yet, so no config is found and the screen shows "Notification was not found in SAP" (or nothing).

Fix: reuse the same loader the Notifications list uses — `getNotificationConfig()` from `src/lib/sapNotifications.ts`, which awaits `fetchSapConfigs`, `fetchSapSystems` and `fetchMiddlewareSettings` before resolving the endpoint, and also matches the "Display Notification" name variant. Apply the same to the post-save verification lookup.

## Cause 2 — Raw SAP date/time values rejected by the inputs

`applySapRowToForm` assigns SAP values straight into the form (lines 123-128). SAP returns `20260827` / `103000` (or `0000-00-00`), while the date/time inputs require `YYYY-MM-DD` and `HH:MM:SS`, so those fields render blank even when the row is found. Breakdown is compared to `X` only, but the live API also returns `1`.

Fix: reuse the existing `cleanDate` / `cleanTime` normalizers already used for the list (exported from `src/lib/sapNotifications.ts`), strip leading zeros on the item sort number, and treat `X`, `1` or `TRUE` as breakdown.

## Also

- Fetch the row via the shared `normalizeNotificationRows` path where practical so the edit screen and the list agree on field mapping (QMNUM matched with leading zeros stripped, multiple item rows merged instead of only the first).
- Keep the loading spinner state, and surface SAP's own failure reason in the toast when the row is genuinely missing.
- Save/PUT payload building, API Settings and every other screen stay untouched.
