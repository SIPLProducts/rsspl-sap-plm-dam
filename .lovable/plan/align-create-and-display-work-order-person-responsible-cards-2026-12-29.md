# Align Create and Display Work Order Person responsible cards with Change

## Confirmed findings
- `src/pages/CreateWorkOrder.tsx` is shared by Create, Change, and Display. The paired Person responsible rows currently render only when `isEditMode && !isDisplayMode`, so Create and Display still use the older unpaired layout.
- The pair, compact-control, label, separator, and responsive CSS selectors in `src/styles/work-order-workspace.css` are likewise scoped to `.work-order-mode-change`.
- Change hides the lower-right `VAWRK` Plant presentation. Create and Display currently append that field when it is absent from the configured slots; in Create it is an editable `WorkOrderDraftInput`, and `VAWRK` is also used by existing defaults and SAP mappings.
- The reference shows two paired rows (Planner Group / Planning Plant, then Work Centre / Plant), compact value controls with `/` separators, followed by aligned Person Responsible, Notification, and Maintenance Activity rows.
- `renderSapSlot` already preserves Create editing, Display read-only behavior, F4 controls, required indicators, and the existing `QMNUM` eye-button navigation.

## Changes
1. Reuse the Change paired-row markup for the Person responsible card in Create and Display as well as Change: Planner Group / Planning Plant, then Work Centre / Plant.
2. Apply the same compact desktop control widths, slash placement, label readability, row/column gaps, alignment, and responsive behavior to all three modes.
3. Keep the existing `VAWRK` Plant field visible in Create and Display. Place it in the existing remaining-field grid after Maintenance Activity Type, so Create retains its editable Plant input and Display retains its loaded value. Keep Change's existing Plant suppression unchanged.
4. Apply the same Notification label and value-to-eye alignment to Create and Display when a Notification value is present, without changing the input, eye button, or navigation.
5. Preserve all field values, manual editing, F4 search, required indicators, validations, Create/Change request builders, Display read-only behavior, and API mappings. No other card or screen changes.

## Technical details
- In `renderSapSection`, make the first-four `sap-person` pairing condition mode-independent. Leave the existing `VAWRK` fallback and Change-only suppression logic intact; the fallback will naturally occupy the remaining grid position in Create and Display.
- Generalize the pair and Person responsible spacing selectors in `src/styles/work-order-workspace.css` to `:is(.work-order-mode-create, .work-order-mode-change, .work-order-mode-display)` where the style is shared. Keep genuinely Change-only rules, such as Damage/Notif. dates locking and Change header rules, unchanged.
- Generalize the Person responsible Notification label and desktop value/eye rules to the three modes only where the existing `work-order-notification-field` and `work-order-notification-value` classes are present.
- Extend `src/test/WorkOrderPersonPairs.test.tsx` with Create and Display coverage for paired groups, retained Plant visibility/value, Notification alignment classes, and existing mode-specific edit/read-only behavior.
- No SAP payload builders, API Settings, database objects, server functions, or deployment configuration change.

## Verification
- Run the focused Person responsible tests and the wider Work Order tests that cover these screens.
- In the running preview, use temporary test data to compare Create, Change, and Display in Light, Dark, and Glass at desktop, wide-screen, tablet, and phone widths.
- Confirm the paired controls and `/` separators align like Change, Plant remains visible in Create and Display, Notification eye navigation still works, and Create editing and Display read-only behavior remain intact.
- Confirm no clipping, overlap, unexpected overflow, or browser errors, and review compilation results. Do not perform live SAP writes or deploy to QAS.
