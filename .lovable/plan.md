# Breakdown Indicator required only for R2

On Create Notification, Breakdown Indicator becomes required only when Notification Type is **R2**. For all other types it is optional.

## Changes
- Save check: block save with "Breakdown Indicator is required." only when the type is R2 and the box is unticked. Other types save without it.
- Red asterisk on the label appears only when the type is R2.
- If the type changes away from R2, any shown red error clears.
- Edit and Display unchanged; nothing about what SAP receives changes.

## Technical details
- `src/pages/CreateNotification.tsx`: `const breakdownRequired = !isEditMode && notifType.trim().toUpperCase() === 'R2'`; use it in the save guard (line ~1028) and label asterisk (line ~1367); show error only when `breakdownRequired`; effect clears `breakdownError` when not required.
- Add a small test: R2 + unticked blocks save; other type + unticked is allowed.
