# Header Data: six small cards in one row

On the Work Order Header Data tab, the row under Person responsible / Dates / Reference object becomes one row of 6 equal cards, side by side:

```text
| Malfnctn data | Damage | Notif. dates | First operation | Person responsible - other fields | Dates - other fields |
```

- Malfnctn data, Damage and Notif. dates stop being tabs and show as three separate cards, all visible at once.
- First operation, Person responsible - other fields and Dates - other fields move up into the same row.
- The top row (Person responsible, Dates, Reference object) stays as it is.
- Inside each narrow card, labels sit above their boxes so the boxes stay readable.
- On smaller screens the 6 cards wrap to 3 per row, and stack one per row on phones.
- Only the layout changes. Fields, values and what gets saved to SAP stay the same, on Create, Edit and Display.

## Technical details
- `CreateWorkOrder.tsx` `renderGroups`: on the header tab, render the `subTab` sections as plain cards instead of the `Tabs` wrapper. Collect them, plus the First operation section and the two "other fields" extra groups, into a `div.work-order-six-row` placed after the top three cards.
- `work-order-workspace.css`: `.work-order-six-row { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(6, minmax(0,1fr)); gap }`. Inside it, fields use a single-column grid (label over input), and nested section grids are forced to 1 column. Breakpoints: 3 columns under 1280px, 1 column under 640px.
- Remove the now-unused subtabs rules only where they would conflict.
