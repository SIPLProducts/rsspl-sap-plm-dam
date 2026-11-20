# Add "Cancel Confirmation" (MASS_CANCEL) to Order Confirmation

## What the user gets
- Each line in the Time confirmation table gets a small selection tick box at the start of the row.
- A new **Cancel Confirmation** button appears next to Save once lines are loaded. It is disabled until at least one line is ticked.
- Clicking it asks "Cancel N confirmation(s) for order X?" then sends them to SAP.
- SAP's own message is shown (e.g. "Active confirmation 0000136140/00000009 not found for this order"). Success only when every reply row says STATUS = TRUE; then the lines are re-fetched from SAP.
- The existing Cancel button (leaves the screen) stays as it is. Save, Fetch, editing and all other behaviour stay unchanged.

## Request sent
```text
POST /dam/iw41/confirmation?sap-client=300
{ "ACTION": "MASS_CANCEL", "ORDER": "<order>",
  "CONFIRMATIONS": [ { "RUECK": "<confirmation no>", "RMZHL": "<counter>" }, ... ] }
```
RUECK/RMZHL come from each ticked line's Confirmation Number and Confirmation Counter as fetched from SAP.

## Technical details
- New `src/lib/orderConfirmationMassCancel.ts`:
  - `pickMassCancelConfig` — active POST config whose body template has `ACTION=MASS_CANCEL` (not by name), matching the Mass Create rule.
  - `buildMassCancelPayload(template, order, lines)` — keeps template scalars, sets ORDER, builds CONFIRMATIONS from line keys (RUECK/CONFIRMATION_NUMBER, RMZHL/CONFIRMATION_COUNTER, case-insensitive), skips lines without a confirmation number.
  - `parseMassCancelResponse` — reuses the Mass Create rule: success only when every row STATUS=TRUE; collects MSGTXT.
- `src/pages/OrderConfirmation.tsx`: selection state (Set of row indexes, cleared on fetch), new button, `handleCancelConfirmations` with a double-submit guard, sent via `callSapViaProxy` (body untouched, CSRF pre-fetch), never retried.
- If no MASS_CANCEL API is configured in API Settings, the button shows a clear message asking to add it (same pattern as Save).
- Tests in `src/lib/orderConfirmationMassCancel.test.ts`: payload shape from the user's sample, failure reply from the user's sample is treated as failure, all-TRUE is success.
- Add one AGENTS.md rule for MASS_CANCEL identification/success.
