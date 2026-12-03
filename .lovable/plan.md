# Work Order Create: Operations tab starts empty

## What changes
- On Create, the Operations tab opens with no rows and the message "No operations added. Click "Add" to add operations." (same as Components). The tab label shows no count.
- Clicking Add creates a row with the existing defaults: Control Key PM01, Work Unit H, Duration Unit H, and the next operation number (first added row 0010, then 0020...).
- Change and Display keep showing SAP's operations unchanged.

## Why it happens today
The template's operation row now carries the PM01/H defaults, so it counts as a filled row and appears on load. Components has no defaults, so it stays empty.

## Technical details (`src/pages/CreateWorkOrder.tsx`)
- Create load: keep the configured template operation row in a ref (for hidden SAP-only fields), and start `operations` and `configuredPayload.OPERATIONS` as empty arrays.
- `addOperation`: build the new row from the stored template row (via `blankVisibleRowValues`, keeping its PM01/H defaults) instead of `rows[0]`, numbering from the row count (0010 first).
- Add an empty-state row to the Operations table, matching Components.
- Save with no operations sends an empty OPERATIONS list, the same as Components does today; all key mappings stay the same.
- Add a test: a fresh Create payload produces zero operation rows; an added row has ACTIVITY 0010, STEUS PM01, ARBEH/DAUNE H.
