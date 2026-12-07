# Eye icon beside Notification on the Work Order screen

## What changes
- On Work Order Create, Change and Display, the "Notification" box (SAP field QMNUM) gets an eye button right beside it.
- The eye shows only when the box has a Notification Number; when empty it is hidden.
- Clicking it opens the Display Notification screen for that number, showing its details.

## Unchanged
- The Notification box itself (typing, value, validations), what is sent to SAP, all other fields and buttons, and Work Order navigation.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: in the two header field renderers (around the `workOrderF4Field` wrappers at ~1081 and ~1174), when `field.key` is `QMNUM` and the trimmed value is non-empty, append a ghost icon button (lucide `Eye`, aria-label "View notification") that navigates to `/notifications/${encodeURIComponent(value)}/display`, matching the existing Notification eye button pattern.
- Small render-only check plus build verification.
