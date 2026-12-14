# Add Record Type Description to Cancel Confirmation

## Change
- Add **Record Type Description** immediately after **Record Type** in the Cancel Confirmation table.
- Reuse the existing shared record-type description resolver already used for Order Confirmation Display: **I20 → Partial Confirmation**, **I40 → Final Confirmation**. Do not introduce a new hardcoded lookup or sample data in the Cancel Confirmation screen.
- Use each loaded confirmation’s existing record type and response description values. Keep operation-only rows blank in the new column and preserve row alignment.

## Preserve
- Keep every current column, selection checkbox, record identity, API configuration, request/response mapping, cancellation action and refresh behavior unchanged.
- Keep unrelated record-type descriptions under the existing shared resolver’s behavior; do not modify that resolver or SAP response values.

## Technical details
The current screen already loads `type` and, for FETCH_DISPLAY replies, `typeText` through the shared overview parser. Render the added cell using the existing `recordTypeText(type, typeText)` helper without changing either parser or transport.

## Verification
- Run the existing record-type and Cancel Confirmation tests.
- Check with controlled API replies that I20 and I40 show the requested descriptions, the column is adjacent to Record Type, and selection still targets the same records.
- Check horizontal scrolling and row alignment at desktop and narrow widths; confirm no API payload changes.
