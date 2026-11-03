Reorder the top row of the Work Order Header Data tab (Create, Edit, Display):

```text
| Technical Object (25%) | Person responsible (50%) | Dates (25%) |
```

- The "Reference object" card is renamed on screen to "Technical Object" and moved to the first position.
- Person responsible moves to the middle, keeping its two inner columns of fields.
- Dates moves to the last position.
- Each card keeps its current width, fields and behaviour. Nothing sent to SAP changes.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: move the `sap-reference` section before the Person responsible section and change its title to "Technical Object".
- `src/styles/work-order-workspace.css`: change the Header row grid from `6fr 3fr 3fr` to `3fr 6fr 3fr`, and point the two-column inner-grid rule at the Person responsible card by its label instead of `:first-child`.
- Update any test that checks the section order or the "Reference object" title.
