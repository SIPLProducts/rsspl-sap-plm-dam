# Move Work Order Location into Additional Data

## Scope
Apply this presentation-only change to Work Order Create, Change and Display. These three modes use the shared Work Order screen and presentation catalog.

## Layout
- Move the Location section into the existing **Additional Data** tab (the current label for Additional).
- Remove the standalone Location tab after relocating its contents.
- Show a single Location section containing exactly these fields, in the screenshot order:
  1. Controlling Area
  2. Company Code
  3. Profit Center
  4. Maintenance Plant
  5. Responsible Cost Center
  6. Cost Center
  7. ABC Indicator
  8. Sort Field
- Use existing compact field styling, aligned labels, values and available SAP descriptions. The screenshot is a field reference, not sample data to populate.
- Do not show extra Location/account-assignment fields or let configured extra fields reappear elsewhere as a result of hiding them.
- Leave the existing Organization section within Additional Data unchanged, including fields it shares with Location. Leave every other tab, header and field unchanged.

## Preserve behavior
- Reuse the existing values, bindings, lookup behavior, validations and read-only Display behavior.
- Preserve Controlling Area `KOKRS`, Company Code `BUKRS`, Profit Center `PRCTR`, Maintenance Plant `SWERK`, Responsible Cost Center `KOSTV`/`RESPCCTR`, and Cost Center `KOSTL` bindings.
- Keep ABC Indicator’s existing six-option dropdown in Create/Change and its fetched read-only value in Display; this move does not introduce a new F4 API.
- Preserve ABC Indicator `ABCINDIC` with existing read aliases and Sort Field `SORTFIELD` with its existing `EQFNR` binding, including intentional clears.
- Retain all hidden data and configured metadata. Do not modify requests, endpoints, response mappings, save verification, or SAP integrations.

## Technical changes
- Update the shared presentation definitions in `src/components/work-orders/workOrderPresentation.ts` for the relocated eight-field Location section and tab list.
- Update the shared rendering in `src/pages/CreateWorkOrder.tsx` only where needed to remove the old tab content, prevent duplicate Location/account-assignment rendering, and keep hidden Location fields out of fallback groups without deleting their stored values.
- Reuse existing description aliases and controls; do not add sample descriptions or infer descriptions from unrelated SAP fields.
- Update existing tests that currently open the Location tab to open Additional Data and target the relocated section. Keep Control-field assertions unchanged.

## Verification
- Check all three modes for exactly eight fields within Location, screenshot order, no standalone Location tab, and unchanged Organization/other tabs.
- Check live-response values and existing description handling with controlled SAP fixtures, read-only Display, ABC selection and manual Sort Field entry.
- Confirm edits survive tab switching and that existing Location payload tests still pass, including explicit clears and both Change request shapes.
- Run focused Work Order tests and read the latest compilation result.
- Check desktop and narrow layouts in the running app, including Glass theme. Use mocked SAP replies for safe visual verification; make no live SAP writes.

## Delivery boundary
No QAS deployment or live SAP write is included. All changes are confined to the requested Work Order presentation.
