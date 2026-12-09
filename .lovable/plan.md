# External Processing popup: swap Vendor for Purchase Requisition

Your screenshot is the Work Order External Processing popup (opened from an operation), so the change goes there.

## Changes
- Remove the Vendor box from the right-hand column.
- Add a Purchase Requisition box directly below Purchasing Group (left column).
- Purchase Requisition is locked (can't be typed in), since SAP assigns the number. It shows the value from SAP on Change and Display and stays empty on Create.

## Not changed
All other fields, Services, OK/Close buttons, and everything sent to SAP. Vendor's value still goes to SAP as before; it just isn't shown.

## Technical details
- `OperationExternalDialog.tsx`: delete the `row('Vendor', box('LIFNR'))` line; add `row('Purchase Requisition', readOnly box for 'BANFN')` after the Purchasing Group row, seeded from the live SAP row like the other values. No change to `EXTERNAL_TO_SAP` or the save builders.
