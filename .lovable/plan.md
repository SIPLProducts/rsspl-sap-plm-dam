# Add "Cancel TECO" action to Work Order Actions

## What you'll see
- A new **Cancel TECO** button in the Work Order Actions toolbar, next to Technical Complete / Cancel Business Completion.
- Enabled only when a work order is selected and the "TECH CANCEL IN WORK ORDER" API is active in API Settings; otherwise its tooltip says "SAP action is not connected" or "Select a work order first".
- Clicking asks for confirmation ("Cancel technical completion of order X?"), then calls SAP.
- Result popup shows SAP's own message (MSGTXT):
  - Success when STATUS = TRUE -> success message, list refreshes.
  - STATUS = FALSE (e.g. "Order number ... is not technically completed") -> error popup with that text. Never retried.

## Technical details
- New `src/lib/sapWorkOrderTechCancel.ts`, mirroring `sapWorkOrderCancelBusinessComplete.ts`:
  - Config = active PUT to `*/dam/workorder/order` whose body template has a `TECHCANCEL` root key (not by name; Change/TECO/Cancel-business PUTs share the address).
  - Payload = configured template with only `TECHCANCEL.AUFNR` replaced by the selected order (`{"TECHCANCEL":{"AUFNR":"..."}}`).
  - Result parser: rows with MSGTXT/NUMBER/STATUS; success only on STATUS=TRUE and no failing row; CSRF/proxy via existing `callSapViaProxy`.
- `src/pages/WorkOrders.tsx`: availability flag, handler, button + tooltip, using the existing shared confirm dialog and SweetAlert pattern of the sibling actions.
- Test `src/test/sapWorkOrderTechCancel.test.ts`: config selection by TECHCANCEL, payload sets AUFNR, the uploaded FALSE reply is a failure with its message, STATUS=TRUE is success.
- Add an AGENTS.md rule for identifying this API. No other APIs or screens change.
