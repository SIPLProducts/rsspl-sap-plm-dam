# Work Center F4 in Work Order Operations

## What changes
- Each Operations row's Work Center (ARBPL) box gets the same F4 picker button already used for the header Main Work Center.
- The picker uses the existing Main Work Center F4 API (no new API, no new config).
- Picking a value fills that row's Work Center only; typing manually still works.
- Shown on Create and Change; Display stays read-only (no picker).

## Unchanged
- API payloads: the chosen value goes into the row's existing ARBPL key in OPERATIONS, exactly as typed values do today.
- Required-field check, Work auto-calculation, Control Key dropdown, Enter-to-open services, header Main Work Center picker.

## Technical details
- `src/pages/CreateWorkOrder.tsx`, Operations cell render (~line 1217): when the column key is ARBPL and not Display mode, wrap the Input with `<SapF4PickerButton field="arbpl" label={workOrderF4Label('arbpl')} onSelect={...}>`, where onSelect runs the same update path as the Input onChange (`updateOperation(idx, boundKey, v)` or `updateConfiguredValue('operations', key, v, idx)`).
- Do not add ARBPL to `workOrderF4Field` globally (avoids side effects elsewhere); scope to the operations cell.
- Add a small test that selecting an F4 value on an operation row sets that row's ARBPL in the OPERATIONS payload.
