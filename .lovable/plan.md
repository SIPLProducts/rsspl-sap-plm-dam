# Make both "Un" (unit) boxes in Work Order Operations accept text

## What is wrong
On the Operations tab there are two "Un" columns:
- **Un next to Work** (work unit, ARBEH). This box already accepts text such as `H` or `hr`.
- **Un next to Dur.** (duration unit). This is the box in your screenshot with the up/down arrows. It still accepts only numbers.

Why the second box only takes numbers: your saved Create Work Order API has no duration-unit field (DAUNE). So the screen shows that column as a temporary on-screen box, not a saved field. Those temporary boxes choose their type from the column title. Because the title is "Duration unit", the word "duration" makes it a number box. Last time I fixed only the boxes linked to saved fields, so this one was missed.

## Fix (only these boxes change)
1. Any temporary box whose title contains "unit" becomes a plain text box. This check runs before the "duration/cost" rule, so Dur., Cost and other number boxes stay as they are.
2. SAP's other names for the same unit fields (`UN_WORK`, `DURATION_NORMAL_UNIT`) are added to the existing free-text list. Then the unit boxes stay text even if your API settings use those names later.
3. Typed text is kept exactly as entered, for example `hr`, `H` or `MIN`. It is never turned into a number.

## What stays the same
- No other field, column, check rule or API request changes.
- The Work unit (ARBEH) and GEWRK continue to be sent to SAP as text, as they are now.
- The duration unit is still **not sent to SAP**, because your Create Work Order API has no DAUNE field. Typing in that box only changes the screen. To send it to SAP, add `DAUNE` to the operation row in that API's settings; then it is sent as text.

## Checks
- Small tests: a "Duration unit" box is a text box; "Dur." and "Cost" boxes stay number boxes; DAUNE, UN_WORK and DURATION_NORMAL_UNIT are free-text fields.
- Open Create Work Order → Operations in the preview, type `hr` into both Un boxes, and confirm the text stays.
- The live site (rsspldam.siplproducts.com) updates only after you publish.

## Technical details
- `src/components/work-orders/WorkOrderDraftInput.tsx` — `workOrderDraftType`: return `'text'` when the label matches `/\bunit\b/i`, before the duration/cost number rule.
- `src/pages/CreateWorkOrder.tsx` — `isFreeTextKey`: add `UN_WORK` and `DURATION_NORMAL_UNIT` next to `GEWRK`, `ARBEH`, `DAUNE`.
- New test `src/test/WorkOrderUnitFreeText.test.ts`.
