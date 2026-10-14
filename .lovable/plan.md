# Enable Work Order tabs (Costs, Partner, Objects, Planning, Control)

## Root cause
The tabs are not broken. They were disabled on purpose in the last redesign: a tab is clickable only when your active Work Order API settings include fields that belong to it.
- **Costs, Partner and Objects** have no field mapping at all, so they are always disabled.
- **Planning and Control** are enabled only when the settings include planning fields (WARPL, PLNNR, …) or administrative fields (ERNAM, ERDAT, AUTYP, …). Your current Create settings have neither. For example, BUKRS is the only Additional Data field.

## Changes (presentation only)
1. **Every tab can be clicked.** Remove the disabled state and the "No connected fields" tooltip, so all ten SAP tabs open like they do in SAP.
2. **Map fields to the new tabs by key.** Only fields that already exist in your settings are used:
   - Costs: cost and estimate keys (e.g. USER4, WAERS, cost or estimate keys)
   - Partner: partner keys and partner rows (PARVW, PARNR, PARTNER…)
   - Objects: object-list keys and rows (OBJECTS, OBJK, SERNR, MATNR at header level)
   If these keys show up in the active API settings or live SAP rows, they appear here automatically.
3. **Tabs with no fields show a short note** inside the tab ("No fields are configured for this tab in the active API settings"). No sample or invented data is added.
4. Every other tab, field, the Save button, the request sent to SAP, the Operations and Components tables, and the Work Orders list stay exactly as they are.

## Technical details
- `CreateWorkOrder.tsx`: drop the `enabled` gating in the `workOrderTabs` map, and render `renderGroups(tab)` or the empty note for each tab.
- `workOrderPresentation.ts`: add `costs`, `partner` and `objects` groups with key lists to `workOrderFieldGroup` and `workOrderGroups`. Only where fields are grouped changes; field data stays the same.
- Update the tests in `WorkOrderPresentation.test.tsx` and `workOrderPresentationGroups.test.ts` (all tabs clickable, empty note, new group placement). Then check in the browser that Create and Change each still send one unchanged POST or PUT.
- Update the Work Order design memory and roadmap.
