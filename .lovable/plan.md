# Remove the two "other fields" cards from Header Data

## What you will see
- The **Person responsible – other fields** card (Work Center) and the **Dates – other fields** card (GSUZP) no longer appear on the Work Order Header Data tab in Create, Edit or Display.
- **First operation** stays on the right half, beside the Malfnctn / Damage / Notif. dates box.
- Hidden from view only: Work Center keeps its current value (for example 3750), and both fields are still sent to SAP exactly as before. Nothing about saving or loading changes.

## Technical details
- `CreateWorkOrder.tsx` `renderGroups`: in Header Data's two-halves mode, stop rendering the `extras` "– other fields" sections. Field values, templates and payload building stay untouched.
- Screenshot check of the Create screen.
