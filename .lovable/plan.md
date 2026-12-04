# Create Work Order: leave out Components when the tab is empty

## Problem
If the Components tab has no rows, the Create request still copies the component rows from the saved API template. That sends rows like `ITEMNO "0010"`, `MENGE 0` and blank fields to SAP. A component row the user added but left blank is sent the same way.

## Fix
- **No component data:** the `COMPONENTS` key is removed from the Create request entirely. This applies when there are no rows, or when every row has no Material, Description or Quantity.
- **Some rows filled:** only the filled rows are sent, exactly as today: same item numbers, mappings, OPER_NO linking and template fields.
- **Unchanged:** Operations, Services, the header, validations, the Change Work Order request and the Component Fetch button.

## Technical details
- `src/lib/sapWorkOrderCreate.ts`:
  - Filter `screen.Components` to rows with a value in ComponentNumber, Description or Quantity (Quantity must be greater than 0).
  - When no rows are left, delete `configured.COMPONENTS` instead of falling back to the template rows.
  - In `normalizeCreateWorkOrderPayload`, stop filling `COMPONENTS` from the sample payload when the source has none.
- `applyWorkOrderComponentOperNos`: confirm it does nothing when `COMPONENTS` is missing.
- Add tests:
  - Empty Components tab gives no `COMPONENTS` key.
  - All-blank rows give no `COMPONENTS` key.
  - A filled row is still sent unchanged.
