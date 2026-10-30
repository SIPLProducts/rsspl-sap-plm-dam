# Header Data top row: three cards across the full width

## What you will see
- **Person responsible**, **Dates** and **Reference object** sit in one row that spans the full screen width, matching your screenshot. There's no empty space on the right.
- **Person responsible** is the widest card, about 40% of the row. Its 10 fields are in two columns of 5, and every field has a normal-width input box. Right now the right column's boxes are squeezed to slivers.
- **Dates** and **Reference object** split the rest equally, with the label on the left and the input on the right.
- The two-halves row below (the Malfnctn/Damage/Notif. tabs on the left, First operation and the other fields on the right) stays as it is.
- On narrower screens the cards stack. No fields, values or SAP behaviour change.

## Technical details
- `work-order-workspace.css`: the old rule `grid-template-columns: 1.7fr 1fr 1fr` was keyed to `:has(> .work-order-subtabs)`. That no longer matches because the tabs now sit inside the two-halves row. Re-key it to `:has(> .work-order-split-row)` so the top row spans the full width again.
- Person responsible fields: fixed label column (~7rem) plus a flexible input inside each of the two columns. Remove the 5.5rem/1fr override that collapses the inputs.
- Screenshot check in Light and Glass on Create, Edit and Display.
