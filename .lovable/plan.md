# Services tab: automatic Net Value and Total

## What changes (Work Order Create and Change, Services popup)
- **Net Value per line** = Quantity x Gross Price. It updates instantly whenever Quantity or Gross Price is typed, and becomes a read-only (calculated) box.
- **Total Net Value** = sum of all lines' Net Values. It fills the **Price** box in the External section (as in your screenshot, Price should show 1000 for 2 x 500), and a "Total Net Value" line is shown under the Services table. Adding or removing a line also recalculates.
- Values are rounded to 2 decimals (e.g. 1000, 12.5). If Quantity or Gross Price is blank or not a number, that line's Net Value stays blank and counts as 0 in the total.
- When SAP fills a line (service lookup), Net Value is recalculated from the returned Quantity and Gross Price.
- **Display** stays read-only and shows SAP's own values unchanged.

## What stays the same
- The SAP field names sent on Save (NETWR / NET_VALUE, PREIS) and everything else in the request, plus the service lookup, Add line, Remove and OK/Close.

## Technical details
- New pure helper `src/lib/workOrderServiceTotals.ts`: `lineNetValue(qty, gross)` and `servicesTotal(rows)`, handling comma decimals.
- `OperationExternalDialog.tsx`: `updateService` and the lookup merge recompute `NETWR` for the edited row and set `values.PREIS` to the total; Add/Remove recompute the total. Net Value input rendered readOnly in edit mode.
- Tests in `src/test/workOrderServiceTotals.test.ts`: 2 x 500 = 1000; two lines sum; blank/invalid input; decimals.
