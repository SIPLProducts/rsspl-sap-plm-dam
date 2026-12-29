# Increase Work Order header label and value readability

## Confirmed findings
- The Change and Display top summary headers share the same field grid, typography rules, and responsive layout.
- Their field labels currently resolve to 14px and their field values to 12px. The title, order number, and order description use separate styles.
- Create shares the existing label rule but has a different summary arrangement; it is outside this request.

## Changes
1. Increase only the Change and Display top-summary field labels from 14px to 15px and field values from 12px to 14px. This includes Order Type, Priority, Company Code, Equipment, Maintenance Plant, Planning Plant, Main Work Center, Functional Location, System Status, and User Status when present.
2. Leave the Change/Display Maintenance Order title, order number, order description, action-button text, and Create header typography unchanged.
3. Preserve the existing four-column/two-column grid areas, field order, gaps, card padding, borders, colors, action widths, and responsive breakpoints. Do not rearrange fields or change any values.
4. Keep all field bindings, read-only behavior, API mappings, validations, and other functionality unchanged.

## Technical details
- Scope the typography override in `src/styles/work-order-workspace.css` to `.work-order-mode-change` and `.work-order-mode-display` under `.work-order-page-heading .work-order-facts`.
- Keep Create on the existing shared label rule and the base value size. Do not change central-header inputs, General Information cards, tables, print styles, or other screens.
- If the larger text would alter wrapping or row geometry, adjust only the scoped text line-height; do not change grid columns, gaps, card dimensions, or action placement to compensate.
- No component logic, database, server-function, integration-configuration, or deployment changes.

## Verification
- In the browser, confirm computed 15px labels and 14px values on Change and Display, with unchanged title/order-number/description sizes.
- Compare Change and Display at desktop, tablet, and phone widths in Light, Dark, and Glass themes; check that field positions, column widths, action alignment, and card styling remain consistent and text remains readable.
- Confirm Create's header typography is unchanged.
- Run the existing focused Work Order header, Display-header, Priority, and read-only-card tests and review compilation results.
- Do not perform live SAP writes or deploy to QAS.
