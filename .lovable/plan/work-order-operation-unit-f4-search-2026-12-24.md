# Work Order Operation Unit F4 Search

## Scope
Add searchable F4 selection to **Work Unit** (the Unit field in the screenshot) and **Duration Unit** in the Operations tab on both Create and Change Work Order. Keep Display read-only and leave other fields unchanged.

## Confirmed current behavior
- Create and Change share the Operations table in `CreateWorkOrder.tsx`.
- The table recognizes Work Unit aliases `ARBEH` / `UN_WORK` and Duration Unit aliases `DAUNE` / `DAUNORE` / `DURATION_NORMAL_UNIT`.
- Notification loads its unit choices using `fetchFunctionalLocationF4Options('units')`.
- The shared SAP search picker already supports searching by code or description, selection, loading feedback and Retry, but does not currently expose the units list.

## Implementation
1. Extend the existing SAP search picker to use the same `units` list as Notification. Reuse its search, loading, empty-state and Retry presentation; do not add sample units or a new SAP endpoint.
2. Place a search button beside Work Unit and Duration Unit on each editable operation row in Create and Change. Allow opening the picker with the F4 key while the relevant input is focused. Keep manual entry available and preserve compact table alignment.
3. Apply the selected unit code only to the corresponding field on the corresponding operation row, using the existing update path. Preserve default units, loaded values, calculations, validation, row identities and Create/Change request shapes. Where a field is screen-only, retain that behavior rather than adding a new payload mapping.
4. Keep Work Order Display and other existing F4 controls unchanged.

## Verification
- Add focused checks for both unit fields, all existing aliases, selecting a value on a later operation row, manual entry, keyboard F4, and search by code/description.
- Verify selected codes reach existing mapped fields in both Create and Change payloads without adding keys or changing unrelated rows.
- Check loading, empty and failed lookup states; retain entered values when lookup fails.
- Exercise Create and Change in the browser and confirm Display remains read-only.
- Run relevant operation-unit, payload and F4 regression tests and review the latest build checks. State separately whether live SAP connectivity was verified.

## Technical boundaries
Changes are confined to existing presentation/search-picker wiring and regression tests. No database, API configuration, endpoint, transport or payload-builder redesign is needed. No publishing or QAS deployment is included.
