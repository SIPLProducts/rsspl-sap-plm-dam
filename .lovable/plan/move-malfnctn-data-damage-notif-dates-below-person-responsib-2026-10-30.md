# Move Malfnctn data / Damage / Notif. dates below Person responsible

On the Work Order Header Data tab, the box with the Malfnctn data, Damage and Notif. dates tabs moves out of the right-hand column and goes back below the top row, like it was before.

- Top row: Person responsible (two columns of 5), Dates and Reference object, side by side.
- Next row: the Malfnctn data / Damage / Notif. dates box, starting under Person responsible and running across the full width.
- Then First operation and the other cards, the same as now.
- Only the look changes. Fields, values and what gets saved to SAP stay the same.

## Technical details
- In `src/styles/work-order-workspace.css`, the desktop rule (around line 286) puts the subtabs in a 4th grid column (`1.7fr 1fr 1fr 1.3fr`, `grid-column: auto`). Change it to 3 columns (`1.7fr 1fr 1fr`) and give `.work-order-subtabs` `grid-column: 1 / -1` so it sits on its own row under the top cards.
- Keep the existing 5 + 5 Person responsible rule and the small-screen single-column fallback.
