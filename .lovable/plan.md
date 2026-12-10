# Work Order Display: open the component External Processing popup

## Cause
On Change, a component with Item Category **N** has a "+" button next to it that opens the External Processing popup. On Display, the Item Category box is shown as plain text and that button is never drawn, so the popup can't be opened. The popup itself already supports read-only mode and reads the same SAP values (Requirement Qty/NOS, Material Group, Purchasing Group/Org, Purchase Requisition/Item, Cost Element, Requisitioner, Tracking Number).

## Fix
- On Display, when a component's Item Category is N, show a small view button next to the read-only IC box (same place as Change's "+").
- Clicking it opens the same popup, titled "Display Maintenance Order …: External Processing – Component 0010", with every box read-only and the search buttons hidden; only Close is available.
- Values come from the same SAP reply as Change. Nothing is saved or sent to SAP; Change and Create stay as they are.

## Technical details
- `src/pages/CreateWorkOrder.tsx`, Components Item Category cells (the three `isItemCat` branches): in `isDisplayMode`, render the existing read-only cell plus an Eye icon button `aria-label="View external processing for component N"` calling `setExternalCompIndex(idx)` when the value is N. The dialog already passes `readOnly={isDisplayMode}`; confirm the confirm button is hidden in read-only and hide it if not.
- Playwright check with stubbed reply: Display → Components → view button → popup shows 362 / 3000 / 0400003195 / Shivaprasad / 12345, all inputs read-only.
