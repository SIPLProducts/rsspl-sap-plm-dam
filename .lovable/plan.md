# Component External Processing popup cleanup

## What already matches
- The Services section is already hidden in the Component (Item Category N) popup; the Operations popup keeps it.
- Struck-through fields Sort String, Vendor, Agreement, Info record, Goods Recipient, Unloading Point, Pl. Deliv. Time, GR proc. time, Supp. Mat. No. and Received are not shown in the popup today.

## Change
- In the Component popup only, remove the **FW Order** row, which is not in the SAP screen.
- Keep Operation Qty, Price, Per, Material Group, Purchasing Group, Purchase Requisition, Cost Element, Requisitioner and Tracking Number exactly as they are.
- Operations popup unchanged.

## Technical details
- `OperationExternalDialog.tsx`: render the FW Order row only when `!hideServices` (the flag already passed only by the Component dialog).
- No alias, draft, payload or builder changes; FRAMEORDER/FRAMEITEM values still pass through untouched.
- Run the existing OperationExternalDialog tests.
