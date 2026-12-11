# Cancel Confirmation: connect the CANCEL_CONFIRMATION API

## What changes for you
On Order Confirmation > Cancel Confirmation, ticking confirmations and pressing **Cancel Selected** will send your new CANCEL_CONFIRMATION request (PUT to `/dam/iw41/confirmation`).

- The confirm window gets a required **Reason** box (e.g. "Incorrect confirmation posted"), sent as REASON.
- After SAP replies, a result window lists each confirmation: confirmation / counter, cancellation number / count, status and SAP's own message.
- Success is shown only for rows where SAP returns status SUCCESS; failed rows show SAP's message. The list reloads after any success.
- Searching, the table, selection and the Display screen stay as they are. If the new API is not set up or switched off, the old MASS_CANCEL cancel is used as before.

## Request sent
```text
{ "ACTION": "CANCEL_CONFIRMATION", "ORDER": "<order>", "REASON": "<typed reason>",
  "CONFIRMATIONS": [ { "OPERATION": "<op, 4 digits>", "COUNTER": "<counter>" }, ... one per ticked line ] }
```

## Technical details
- New helpers in `src/lib/sapOrderConfirmation.ts`: `pickCancelConfirmationConfig` (active PUT on */dam/iw41/confirmation whose template ACTION = CANCEL_CONFIRMATION, case-insensitive; fallback name "cancel confirmation"), `buildCancelConfirmationPayload` (keeps template key casing, never retried), `parseCancelConfirmationResult` (reads `results[]`: confirmation, counter, cancellationNo, cancellationCount, status, message; ok only if every row is SUCCESS/TRUE; falls back to top-level MESSAGE).
- Must not collide with Cancel Display / Fetch Display / Confirmation Detail pickers (they match their own ACTION).
- `OrderConfirmationCancel.tsx`: selection key also stores the operation; reason dialog; result shown with SAP messages; MASS_CANCEL path untouched as fallback.
- Test `src/test/orderConfirmationCancelWrite.test.ts`: exact payload for order 210000000315 / op 0020 / counter 23, sample reply parsed as success with cancellation 136141 / 29, a non-SUCCESS row reported as failure.
- Add one `src/lib/AGENTS.md` rule.
