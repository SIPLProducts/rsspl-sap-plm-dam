# Work Order Create/Edit visual redesign

## Scope
Redesign **Create Work Order and Change Work Order only**, including their existing Operations and Components tabs, to match the Notification screen’s clean, modern presentation. Leave the Work Orders list and Notification screens unchanged.

Use the uploaded SAP screenshots as reference for Work Order field organization—not as sample data or a requirement to introduce additional tabs, fields, or actions.

## Design changes
1. **Page heading and actions:** Match Notification’s typography, spacing, and aligned Save/Cancel buttons. Keep existing button behavior, loading states, and availability unchanged.
2. **Order details:** Replace the floating-card presentation with clearly titled, full-width grouped sections. Organize existing fields into order information, reference object, responsibility/planning, dates, and description where applicable. Retain every configured field, label, required indicator, existing control type, and fallback field; keep unmatched configured fields visible.
3. **Tabs:** Give Operations and Components the same icon-and-underline treatment as Notification. Retain the current default tab and tab behavior; do not introduce SAP screenshot tabs that are not currently available.
4. **Tables:** Match Notification’s subtle header shading, row spacing, alternating rows, focus treatment, and compact Add/remove controls. Preserve configured columns, row order, editable/disabled states, and original row values. Add accessible names to icon-only remove controls.
5. **Responsive layout:** Stack fields and heading actions on narrow screens, expand grouped fields into columns when space allows, and contain horizontal scrolling within wide tables. Match Notification’s Manrope typography, semantic white/gray/blue palette, and restrained borders.

## Functionality safeguards
- Keep all state, field bindings, defaults, dropdown options, validation, detail loading, save/cancel behavior, and Add/remove handlers unchanged.
- Do not alter API settings, SAP transports, CSRF flow, retries, payload builders, configured templates, row metadata, response handling, or business logic.
- Do not copy example order numbers, statuses, plants, descriptions, or other values from the document.
- Do not add Notification-specific actions, F4 integrations, or a new status-resolution mechanism.

## Technical approach
- Limit presentation changes to `src/pages/CreateWorkOrder.tsx` and a new locally scoped Work Order stylesheet, using existing shadcn controls and semantic design tokens.
- Mirror Notification’s visual rules without modifying its stylesheet or Notification-domain components; reuse the existing local Manrope font files.
- Keep Work Order SAP modules untouched. Record the local styling boundary in the architecture rules during implementation.

## Verification
- Run the existing Work Order create/change/lookup/display tests and relevant Notification regressions.
- Add focused Create/Edit presentation checks for visible fields, tab switching, disabled controls, and Add/remove behavior.
- Verify both screens at narrow, medium, and wide widths, including long labels and wide configured tables.
- With controlled API responses, exercise detail loading, field editing, Operations/Components Add/remove, Save, and readback; compare request bodies to the existing contracts. Make no live SAP writes.
- Confirm the preview has no build or browser errors and that the Work Orders list and Notification screens remain unchanged.