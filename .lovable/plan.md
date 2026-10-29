# Work Order Operations tab — SAP layout

Make the Operations tab on Create and Edit Work Order look like SAP's Operation Overview: proper column names in SAP order, not raw keys like `OPERATIONS[].WORKHOURS`.

## What you will see
- A row of SAP-style sub-tab buttons above the table: General, Internal, External, Dates, Act. Data, Enhancement. Only **General** shows data for now. The others say "Not available in the current API".
- The table's columns follow SAP's order and names:

```text
OpAc | SOp | Work ctr | Plant | Cont... | StTextK | Operation short text | Actual work | Work | Un | Number | Dur. | Un | C.Key | ActTyp
```
- Each column is tied to the field SAP already sends or accepts (for example OpAc = ACTIVITY, Work ctr = ARBPL, Plant = WERKS, Control key = STEUS, Operation short text = LTXA1, Work = WORKHOURS/ARBEI, Un = ARBEH, Number = ANZZL, Dur. = DAUNO, Un = DAUNE, C.Key = INDET, ActTyp = LARNT, Actual work = ISMNW).
- Columns with no matching API field are greyed out and read-only, so nothing new gets sent to SAP.
- Any extra fields in your API settings that aren't in this SAP list still show, after the SAP columns, with readable names.
- Small text, tight rows, sticky first column, side-scroll on small screens, same theme as the rest of the screen.
- The Calculation Key (C.Key) becomes a dropdown only if the API provides values. Otherwise it stays a text box.

## What stays the same
- Add / remove operation, what is sent to SAP on Save, Work Center Enter lookup, Control Key fill-in, Display mode, and all other tabs.

## Technical details
- Add an `OPERATION_COLUMNS` layout (label, alias keys, width, unit pairing) in `workOrderPresentation.ts`.
- In `CreateWorkOrder.tsx`, order `fieldsBySection('operations')` by that layout; match configured fields by alias, case-insensitive; unmatched layout columns render disabled; leftover configured fields appended with a humanised label.
- Inputs keep using the existing `operationBindings` / `updateConfiguredValue` paths, so request payloads are unchanged.
- Sub-tab bar is presentation-only state.
- Add a test asserting column order/labels and that unmapped columns are read-only and excluded from the payload.
