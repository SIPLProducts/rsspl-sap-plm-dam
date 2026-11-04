Fill the Breakdown Duration Unit box in Edit (and Display) from the selected notification's SAP reply.

Cause: the unit box only receives a value after the downtime calculation runs; when an existing notification loads, SAP's `unit` (e.g. "H") is never copied into it, so Edit shows "Select unit".

Fix
- When a live notification row loads into the form, set the on-screen unit from SAP's `UNIT` / `unit` (falling back to `MAUEH`), matched case-insensitively.
- If that value isn't in the unit list, it is still shown (the box already adds unknown values as an option).
- A later downtime calculation or a user's pick still replaces it, as today.

Technical details
- `src/pages/CreateNotification.tsx`, `applySapRowToForm`: add one `setScreenUnit(...)` call reading the live row. No payload, API, validation or save changes.
- Add a small check that loading a row with `unit: "H"` shows H in the unit box; run Notification tests.
