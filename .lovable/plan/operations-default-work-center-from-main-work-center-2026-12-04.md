# Operations: default Work Center from Main Work Center

When a Main Work Center is filled on the Work Order screen (typed, picked with F4, or loaded from SAP/notification), each Operation row's Work Center (ARBPL) gets that same value by default. The user can still change it per row with the existing F4 button or by typing.

## Behaviour
- **New operation (Add):** the row's Work Center starts with the current Main Work Center.
- **Main Work Center changes:** rows whose Work Center is empty, or still equals the previous Main Work Center (not changed by the user), follow the new value. Rows the user changed themselves are left alone.
- **Change / Display of an existing order:** Work Centers already returned by SAP for operations are never overwritten; only empty rows get the default.
- The default goes into the same ARBPL field the request already sends, so the request shape is unchanged.
- Unchanged: F4 picker, Control Key lookup on Work Center, validations, Create/Change payload builders, Components, other fields.

## Technical
- `src/pages/CreateWorkOrder.tsx`:
  - `addOperation`: set ARBPL on the new configured row (and bound field if any) to `form.WorkCenter`.
  - Track a `userEditedOpWorkCenter` set of row indexes, marked in the ARBPL input/F4 handlers.
  - Effect on `form.WorkCenter` change: for each operation row not in that set and whose ARBPL is blank or equals the previous Main Work Center, write the new value through the existing `updateConfiguredValue('operations','ARBPL',v,idx)` / `updateOperation` path. Skip in Display mode and while SAP hydration is applying live rows.
- Small test: new operation row receives the Main Work Center; a user-edited row is not overwritten.
