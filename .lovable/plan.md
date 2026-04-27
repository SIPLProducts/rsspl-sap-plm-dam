Reason for the issue:

The Create Work Order screen currently ignores the description you type when creating the SAP request. In `handleSave`, it sends only:

```ts
const payload = normalizeCreateWorkOrderPayload(loadCreateWorkOrderTemplate());
```

That means the request uses the saved API Settings template, including the old `KTEXT`, instead of the current screen value from `form.Description`. The work order saved into the app also uses the local form, but the payload sent to SAP still has the old description.

Plan:

1. Keep API Settings as the base template
   - Continue loading the working API Settings payload so SAP still receives the same valid structure and required default values.
   - This avoids returning to the old invalid work center/problem values.

2. Bind current screen fields into the payload before sending
   - Build the SAP create payload from the saved template plus the current screen values.
   - Specifically bind:
     - `KTEXT` from `form.Description`
     - `AUFNR` from `form.OrderNumber`
     - `AUART` from `form.OrderType`
     - `PRIOK` from `form.Priority`
     - `INGPR` from `form.PlannerGroup`
     - `QMNUM` from `form.NotificationNumber`
     - `EQUNR` from `form.Equipment`
     - `TPLNR` from `form.FunctionalLocation`
     - `IWERK` / `VAWRK` from `form.PlanningPlant`
     - `VAPLZ` from `form.WorkCenter`
     - `ILART` from `form.MaintenanceActivityType`
   - Bind operation and component rows from the screen while preserving SAP-specific defaults like `STEUS`, `WERKS`, `ITEM_CAT`, etc.

3. Remove stale-description behavior
   - The final payload will use the description typed on the Create Work Order screen.
   - Example: if you type `NEW TEST DESCRIPTION`, the outgoing SAP body will contain:

```json
{
  "KTEXT": "NEW TEST DESCRIPTION"
}
```

4. Save the created work order with the actual submitted values
   - After SAP returns success, save the work order in the app using the same screen values and SAP-created order number.
   - This ensures the Work Orders list shows the new description, not the old template description.

Technical details:

- Modify `src/pages/CreateWorkOrder.tsx`.
- Add a small helper to merge the working API Settings template with the current form/operation/component state.
- Keep the successful API Settings template as fallback only, not as a hardcoded replacement for all screen input.
- No database or backend changes are needed.