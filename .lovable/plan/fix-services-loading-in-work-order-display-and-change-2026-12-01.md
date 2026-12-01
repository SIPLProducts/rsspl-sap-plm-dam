# Fix Services loading in Work Order Display and Change

## What is wrong
In the External Processing popup (operation 0010 on order 210000000340), the Services table shows line 10 with every box empty.

The SAP Fetch reply sends services as a separate list at the top of the reply. Each line is tied to its operation by `ACTIVITY` ("0010"). The popup only looks for services inside the operation's own row, so it finds nothing and shows one empty line.

## Fix
1. Keep the reply's `SERVICES` list when the order loads in Display or Change.
2. When the popup opens for an operation, give it only the service lines whose `ACTIVITY` matches that operation number. Compare without leading zeros, so "10" and "0010" both match.
3. Map the reply fields to the existing columns:
   - Line ← `SRV_LINE`
   - Service No. ← `SERVICE_NO`
   - Short Text ← `SHORT_TEXT`
   - Quantity ← `QUANTITY`
   - Unit ← `UOM` (added next to `MEINS`/`UNIT`)
   - Gross Price ← `GROSS_PRICE`
   - Currency ← `CURRENCY`
   - Cost Element ← `GL_ACCOUNT` (added next to `SAKTO`/`COST_ELEMENT`)
   - Net Value ← `NET_VALUE`
   - Tax Tariff Code ← `TAX_TARIFF_CODE` (left blank when SAP doesn't send it)
4. Fill the popup's Material Group box from the service's `MATL_GROUP` when the operation row has none.
5. Show empty or null values as blank. If an operation has no services, keep today's single empty line.

## Unchanged
Anything already typed in the popup still wins over SAP values. Service-number lookup, Save requests, validations, the Create screen and other tabs all stay as they are.

## Technical details
- `CreateWorkOrder.tsx`: read the top-level `SERVICES` array from the fetched reply and pass the matching rows as a new optional `sapServices` prop.
- `OperationExternalDialog.tsx`: `parseServices` uses `sapServices` first and the old nested lookup as a fallback. Add the aliases above and map `SRV_LINE` to `LINE`.
- Add a small test that uses the uploaded reply and checks that operation 0010 gets service 5102626 with quantity 10, unit TAG and net value 1000.
