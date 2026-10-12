# Sequential numbering in Tasks and Activities

## Scope
- Apply to Notification Create and Edit, in the Tasks and Activities tabs only.
- Keep the existing column labels: **Task Sort Number** in Tasks and **Item Sort Number** in Activities.
- Preserve the table layout, other fields, tabs, and existing functionality.

## Changes
1. Display read-only serial numbers derived from each row’s displayed position: 1, 2, 3, and so on. Do not require an API value or sort rows by a generated number.
2. Recalculate numbers automatically on every render, including after adding, removing, or changing the displayed row order. Keep the current row order; do not add reordering controls.
3. Keep generated numbers presentation-only. Preserve underlying configured values, original task identifiers, item associations, and row metadata; do not insert generated serials into Create/Change requests or task-action payloads.
4. Ensure edits, deletion, and group/code selections continue to target the correct underlying row. Leave existing Items and Causes numbering unchanged.

## Technical details
- The shared `renderArraySection` currently generates sequential read-only values for Causes, while Tasks and Activities render configured sort-number values as editable inputs.
- Extend this presentation handling to `TASK_SORT_NO` for Tasks and `ITEM_SORT_NO` for Activities, recognizing configured key casing. If the relevant configured column is absent, supply a display-only column with the existing label, without modifying the API template.
- Keep the existing original-row indexing and request construction intact. No new API requests, middleware changes, or changes to loading, save verification, task actions, or field lookup behavior.

## Verification
- Test both tables with empty, blank, and populated API sort values; numbering must always follow displayed order.
- Verify consecutive numbering after adding rows, deleting first/middle/last rows, and changing row order in tests.
- Verify remaining row edits and group/code selections stay attached to the correct records, with original identifiers and request values preserved.
- Run focused Notification regression tests and controlled Create/Edit browser checks with request inspection and readback. Do not perform live SAP writes.