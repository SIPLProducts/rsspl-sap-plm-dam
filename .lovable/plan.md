# Display Order Confirmation — SAP-style layout

Restyle the Display PM Order Confirmation screen to match the two reference screenshots, using the app's existing look (emerald/gold, cards, no new colours). Only how the screen looks changes; the SAP call, its reply reading and the order lookup stay as they are.

## What the user will see

1. **Title bar** "Display PM Order Confirmation: Confirmation Overview", with a slim toolbar under it holding two toggle buttons: **Confirmations** and **Dates** (like SAP's two overview layouts).
2. **Order row**: label "Order" on the left, the order number box with a small search button beside it, and the order description shown right after it (as in SAP: "test for confirmation").
3. **Panel "Confirmations for Operations and Suboperations"** with a grey selector column on the left and frozen header row.
   - **Confirmations view** (screenshot 1): Op., SubO, Ty., Spl, Conf., F, C, Pstg Dt., Work Ctr, Act. Work, Un., ATy., Description, Ty.
     - Operation row: operation number and description shown as blue links-style text.
     - Each confirmation line below it: running number 1, 2…, read-only F (final) and C (clear reservations) tick boxes, posting date, work centre, actual work, unit, type (e.g. I40).
   - **Dates view** (screenshot 2): Op., SubO, Ty., Execution Start, Execution End D, Forecast work, Work, Earl.start date, Latest start, EarliestEndDate, Lat.finish date — dates on the operation row, Forecast work / Work also shown on each confirmation line.
4. Light alternate row shading, horizontal scroll on small screens, existing loading/error/"No confirmations found" messages unchanged.

## Notes
- Values SAP's reply doesn't carry yet (SubO, Ty., Spl, ATy., F/C ticks) stay blank/unticked; if the reply already contains them under the confirmation line (e.g. a final-confirmation flag) they are shown, read-only.
- Dates keep the current DD.MM.YYYY format.

## Technical details
- Edit only `src/pages/OrderConfirmationDisplay.tsx` (layout, view toggle state) and, display-only, extend `ConfirmationLine` in `src/lib/orderConfirmationDisplay.ts` with optional `counter`, `finalConf`, `clearRes`, `forecastWork`, `work` read from existing reply keys if present; no request changes.
- Keep `orderConfirmationDisplay.test.ts` passing; add one case for the new optional fields.
