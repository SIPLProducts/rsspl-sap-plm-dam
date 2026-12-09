# Wider Service No. and Short Text in the Services popup

## What changes
In the Services table of the External Processing / Services popup, the Service No. box gets a fixed width that fits a full service number with the search button beside it, and the Short Text box gets a wider width so the text isn't cut off. Both sit side by side with the same spacing as the other columns. Other columns, buttons and behavior stay the same.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx` (service cell input, ~line 141): replace `min-w-16` with a per-column width: `w-28` for `SRVPOS` and `w-56` for `KTEXT1`; other columns keep `min-w-16`. Styling only.
