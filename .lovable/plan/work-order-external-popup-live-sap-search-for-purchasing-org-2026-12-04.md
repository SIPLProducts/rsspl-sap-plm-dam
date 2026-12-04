# Work Order External popup: live SAP search for Purchasing Organization

## What changes
In the Operation **External** popup, the Purchasing Organization box (the second box after "Purchasing Group /") gets the same search button used for Maintenance Activity and Revision. Clicking it loads the list live from your "F4S IN WORK ORDER" SAP API (`ekorg`, for example `3000 - REEL-Central POrg`; entries without a name, such as `0002`, show just the code). Picking one fills the box, and it goes to SAP as `EKORG` on that operation, the same as typing it does today.

- No fixed list in the app: options come only from SAP's `ekorg` reply.
- Typing by hand still works; there is no button in read-only/Display mode.
- Nothing else changes: other boxes, checks and the data sent to SAP stay as they are.

## Technical details
- `src/components/shared/SapF4PickerButton.tsx`: add `'ekorg'` to the field type, label "Purchasing organization", fetch through `fetchWorkOrderF4Options` like `ilart`/`revnr`, and map `EKORG` in `workOrderF4Field`.
- `src/components/work-orders/OperationExternalDialog.tsx`: next to `box('EKORG')`, when not read-only, render `SapF4PickerButton field="ekorg"` whose selection sets `values.EKORG` (same state the box already writes, so the existing confirm → payload path is unchanged).
- Tests: parse an `ekorg` reply (including a blank label); `workOrderF4Field('EKORG') === 'ekorg'`.
- Extend the Work Order F4 rule in `src/lib/AGENTS.md` to include `ekorg`.
