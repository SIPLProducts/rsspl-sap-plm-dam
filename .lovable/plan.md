# Combine Work Order Organization and Location

## Scope
- In the shared Work Order Create, Change, and Display **Additional Data** layout, replace the separate **Organization** and **Location** cards with one card named **Organization and Location**.
- Keep the Organization field order and labels, then append the Location-only fields. Show these ten visible fields exactly once: Company Code, Controlling Area, Responsible CCtr, Profit Center, Object Class, Main Plant, Maintenance Plant, Cost Center, ABC Indicator, and Sort Field.
- Remove the duplicate Controlling Area, Company Code, Profit Center, and Responsible Cost Center entries by retaining the existing Organization slots, including **Responsible CCtr**. Keep **Process Group** hidden as it is today; Main Plant and Maintenance Plant remain separate fields because they use different SAP keys.
- Preserve the current SAP aliases, text/description bindings, dropdowns, F4 behavior, loaded values, edit persistence, validations, UI styling, and Display read-only behavior. Do not change other tabs, cards, APIs, or payload builders.

## Technical details
- Update `src/components/work-orders/workOrderPresentation.ts`: keep the existing `sap-organization` section key for compatibility, rename its title to `Organization and Location`, append only the Location slots for `SWERK`, `KOSTL`, `ABCKZ`, and `EQFNR`, and remove the separate `sap-location` section.
- Reuse the existing slot definitions and aliases without adding request keys or changing `CreateWorkOrder.tsx` write logic. The existing dynamic renderer should produce the single card; its `slottedPaths` handling must continue to prevent duplicate fallback fields.
- Update the affected layout and display tests to expect one `Organization and Location` region, no separate Organization/Location regions, the ten visible labels, one control per shared SAP field, and the existing fetched values and Sort Field edit persistence.

## Validation
- Run the focused Work Order presentation, Additional Data, Location, and fetched-field tests.
- Check Create, Change, and Display in the browser at desktop and phone widths in Light and Glass themes: one combined card, no duplicate fields, preserved values/descriptions, working ABC Indicator and Sort Field behavior, and no SAP writes from the UI checks.
