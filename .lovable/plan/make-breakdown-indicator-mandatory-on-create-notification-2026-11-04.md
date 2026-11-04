# Make Breakdown Indicator mandatory on Create Notification

Breakdown Indicator is a tick box, so "mandatory" means it must be ticked before a new notification can be created.

## What changes
- The label shows a red asterisk: **Breakdown Indicator (MSAUS) \***.
- On Create, clicking Create/Save with the box unticked stops the save, shows the error "Breakdown Indicator is required." and outlines the box in red under it. The error clears once it is ticked.
- Edit and Display work as before. Payloads, other checks and SAP calls don't change.

## Technical details
- `src/pages/CreateNotification.tsx`: in the save handler, next to the existing "Notification Type and Description are required" check, add `if (!isEditMode && !breakdown)` → set `breakdownError`, `toast.error(...)`, return before any SAP call.
- Add local `breakdownError` state, cleared in `onCheckedChange`. `renderBreakdown` shows the asterisk, `aria-invalid`, red ring and inline message.
- Add one test: Create with the box unticked doesn't call SAP and shows the error.
