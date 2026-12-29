# Match the Display Work Order header to Change Work Order

## Confirmed findings
- Both screens use `src/pages/CreateWorkOrder.tsx`; Display is `/work-orders/:orderNumber/display` and Change is `/work-orders/:orderNumber`.
- Display currently uses the older summary order and places Equipment and Functional Location in a separate `work-order-reference` block. Change uses one ten-field summary grid: Order Type / Priority / Company Code / Equipment, then Maintenance Plant / Planning Plant / Main Work Center / Functional Location, with System Status and User Status below.
- The four-column grid, status wrapping, action alignment, larger labels, and highlighted summary/Order Details cards are currently scoped to Change. Display retains the base header styling.
- Display already has its own read-only behavior and Change/Close actions; these must not be replaced by Change's editable controls or Save/Cancel actions.

## Changes
1. Give Display the same summary field arrangement and labels as Change. Move Equipment into the Order Type row and Functional Location into the Maintenance Plant row, and remove Display's separate reference block so those values are not duplicated. Keep Create's existing summary unchanged.
2. Reuse Change's header presentation for Display: the same grid positions, label/value typography, spacing, status wrapping, right-aligned action stack, responsive breakpoints, and summary-card borders/highlights. Apply the same card treatment to Display's existing Order Type / Order Number / Description strip without changing its fields.
3. Preserve Display's values and behavior. Keep the current Display read accessor for every field, including `IWERK` for the newly matched Planning Plant label and `GEWRK` for Main Work Center; do not substitute Change-only work-center or Planning Plant fallback logic. Do not change normalizers, payload builders, API configuration, or SAP requests.
4. Keep Display read-only, with its Display Maintenance Order title and Change/Close buttons. Do not add Save, editable controls, F4 buttons, or row actions. Blank values remain omitted as they are today, while the defined grid positions keep the remaining fields aligned.
5. Add a Display header region label for reliable accessibility and testing, without changing navigation or actions.

## Technical details
- In `src/pages/CreateWorkOrder.tsx`, share the Change/Display summary field definition and value-rendering structure, while retaining mode-specific value resolution and actions. Restrict the separate reference block to Create only.
- In `src/styles/work-order-workspace.css`, extend only the relevant Change header and Order Details selectors to Display. Do not extend Change-only Person responsible pairs, Damage/Notif. dates rules, editable-field styles, or other General Information cards.
- Add focused Display-header tests, reusing mocked SAP detail data and the `/work-orders/42/display` route. No database, server-function, integration-configuration, or deployment changes.

## Verification
- Test the Display field order, Planning Plant label, Equipment/Functional Location placement, and absence of a duplicate reference block.
- Test that Display keeps the existing response values for `IWERK`, `GEWRK`, and the other summary keys, remains read-only, and shows Change/Close rather than Save/Cancel.
- Run the focused Display test plus the existing Work Order header, read-only-card, Priority, and paired-field tests; review compilation results.
- Compare Display and Change in the browser at desktop, tablet, and phone widths in Light, Dark, and Glass themes, checking field positions, text wrapping, action alignment, and the Order Details strip.
- Do not perform live SAP writes or deploy to QAS.
