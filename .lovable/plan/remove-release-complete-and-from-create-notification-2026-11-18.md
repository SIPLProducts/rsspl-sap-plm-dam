# Remove Release, Complete and ⋮ from Create Notification

On the **Create Notification** screen only, remove the top-bar Release button, Complete button and the ⋮ (more actions) menu. These are already greyed out there ("SAP action is not connected").

Unchanged: the Notifications back button, Create/Edit/Display tabs, Save, Scan QR and everything else on Create; Edit and Display keep their Release, Complete and ⋮ actions exactly as now.

## Technical details
In `src/pages/CreateNotification.tsx` toolbar, replace the non-edit fallback (disabled Release/Complete tooltips) with `null`, and delete the `!isEditMode` DropdownMenu. Leave unused imports only if still used elsewhere; otherwise remove them.
