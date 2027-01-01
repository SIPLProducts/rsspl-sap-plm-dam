# Work Order Control cards read-only

## Scope
- In Work Order Create and Change, make **Control → Administrative data** and **Control → Parameters** non-editable.
- Preserve the existing card order, labels, field sizes, grid layout, visibility, loaded values, defaults, field bindings, validations, and SAP mappings.
- Leave **Planning indicator**, every other card and field, Display, and all SAP request/response behavior unchanged.

## Technical details
- Update `src/pages/CreateWorkOrder.tsx` in the shared `renderSapRows` renderer: wrap only the `sap-admin` and `sap-parameters` section contents in a disabled fieldset when the screen is not Display, using the existing borderless, spacing-neutral fieldset styling so the layout does not shift.
- Keep the existing `workOrderSapSections` definitions, aliases, `sapSlotControl` bindings, `ORDPLANID` synchronization, hydration/default logic, and change handlers intact. Disabling the controls must not clear values or alter payload construction.
- Keep `sap-planning-indicator` outside the disabled wrapper so its radio choices remain editable in Create and Change and continue updating the shared Order Planning ID. Display remains under its existing read-only behavior.
- Do not change API settings, payload builders, validations, other tabs, or other screens.

## Validation
- Extend the Control visibility coverage to assert that both regions still render with their current values and that their visible controls are disabled in Create and Change.
- Update `WorkOrderIndicator.test.tsx` to edit through the Planning indicator rather than the now-disabled Administrative data Order Planning ID box; retain the shared-value, payload-mapping, and Display read-only assertions.
- Verify that Planning indicator and a representative field outside the two cards remain editable in Create/Change, and that Display remains read-only.
- Run the focused Work Order tests and browser checks for Create/Change Control in Light and Glass themes at desktop and phone widths. Do not send live SAP writes.
