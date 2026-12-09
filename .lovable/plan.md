# Services popup for Item Category N (Components tab)

## What changes
On the Components tab (Create and Change), choosing **N Non-stock item** in a line's IC dropdown opens a popup with the same layout as the Operations External Processing / Services popup in your screenshot:
- Title: "Component <item>: External Processing".
- **External** box: Operation Qty + unit, Price + currency, Per, Material Group (search), Purchasing Group (search) / Purch. Org (search), Purchase Requisition / Requisition Item on the left; Cost Element, Requisitioner, Tracking Number, FW Order on the right.
- **Services** box: Line, Service No. (search), Short Text, Quantity, Unit, Gross Price, Currency, Cost Element, Net Value, Tax Tariff Code, delete icon, "+ Add line", Total Net Value.
- OK and Close buttons.

A small "+" button appears beside IC on N lines so the popup can be reopened. Display mode opens it read-only. Other IC values behave exactly as now.

## What does not change
No SAP request, field mapping or check changes. Values typed in this popup are kept on screen for that component line only and are **not sent to SAP** yet, because there is no agreed mapping for component services. When you share the SAP fields for component services, they can be connected.

## Technical details
- Reuse `OperationExternalDialog` with a new optional `title` prop (layout identical); pass a live-only row from the matching SAP component (Change/Display) or `{}` (Create).
- `CreateWorkOrder.tsx`: new `externalCompIndex` state; IC `<select>` onChange opens it when value is `N`; popup values saved to `uiFields` under `components.<idx>.ext.*`, which no payload builder reads.
