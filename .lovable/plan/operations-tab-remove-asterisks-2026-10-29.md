# Operations tab — remove asterisks

- On Create and Edit Work Order, the Operations table's column labels no longer show the `*` mark (for example "ActTyp *" becomes "ActTyp").
- Only the label text changes. Required checks on Save, the fields themselves, and what is sent to SAP stay the same.

## Technical details
- `CreateWorkOrder.tsx`: drop `{col.field?.required ? ' *' : ''}` from the Operations `TableHead`. No other sections touched.
