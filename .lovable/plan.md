# Fix Work Order Save (Change Work Order PUT)

## What I found

I rebuilt, without sending it, the exact request the app makes when you press Save on order 210000000295. I used SAP's live details for that order and your saved Change Work Order settings, then compared it field by field with your Postman body.

- **Address, method, body shape:** the same as Postman (PUT `/dam/workorder/order?sap-client=300`, a list holding one row, lowercase keys).
- **Connection server:** online. The security-token step it runs before each save answered in 0.4 seconds, so it is not what slows the save down.
- **One value is different:** `anzzl` (capacity / number of persons on the operation)
  - Postman sends `2`, which is SAP's real value for this order.
  - The app sends `0`.
  - Cause: when the Edit screen loads, the blank value from the saved settings (`0`) is treated as a real value and wins over SAP's `ANZZL: 2`. The same mistake can hit `dauno`, `rueck`, `ofmnw`, `indet`, `larnt`, `steus`, `vsttxt`, `kostl`, `bukrs`, `wek_centr`, `op_werks`, `comp_werks`, `item_cat`, `bdter` and `audisp` whenever SAP's value isn't the blank default.
  - With 2 persons but a capacity of 0, the operation contradicts itself. That likely explains why SAP stalls or rejects the app's save while the same save from Postman succeeds. I'll confirm this with the live test in step 4.
- **Hidden risk:** Save picks its API by the shared address `/dam/workorder/order`. Technical Completion and Cancel Business Complete use the same address with PUT, and their saved settings contain a fixed sample order (210000000201). Today Save picks the right one only because Change Work Order was created first. If the settings are ever re-created in a different order, Save could technically complete the wrong order.

## Changes

1. **Use SAP's live values first.** When the Edit screen loads an order, each operation and component value comes from SAP's reply. The blank defaults in the saved settings fill in only where SAP sends nothing. Your edits on screen still win over both. No keys are added or removed, and numbers stay numbers.
2. **Always pick the right Save API.** Save uses only an active PUT named Change Work Order whose saved body is the list-of-rows shape. It never uses Technical Completion or Cancel Business Complete. Their buttons keep their own separate APIs, unchanged.
3. **Clearer save errors.** If SAP times out or the connection server is offline, the popup says so in plain words. You won't see a raw or blank error. Save still never resends on its own, so a change can't be applied twice.
4. **Live test (this is a real SAP save).** Approving this plan lets me send one Save for order **210000000295** through the app's own sending path. It will carry exactly the values in your Postman body, so nothing about the order changes. I'll report SAP's reply word for word. If it still times out, I'll check the connection server's request log for that one save and report the next difference I find. I won't guess at it.

## Not changed

Create, Release, Technical Completion, Business Complete, Cancel Business Complete, Display, lookups, and all Notification, Gate Pass and Material Slip screens.

## Technical details

- `src/lib/sapWorkOrderChange.ts` `buildChangeWorkOrderPayload`: for the operation and component keys (and `kostl`, `bukrs`, `wek_centr`, `op_werks`), read the live SAP value (OPERATIONS[0] / COMPONENTS[0] / header) before `ConfiguredPayload`. Use `ConfiguredPayload` only when it differs from the template's own placeholder, meaning a real edit or a hydrated value.
- `src/pages/CreateWorkOrder.tsx` hydration (around line 429): stop passing the empty template row as `ConfiguredPayload`, so placeholders can't overwrite live values. The save call is unchanged.
- `getChangeWorkOrderConfig`: filter active PUT configs to those whose parsed template is an array of rows with a `number` key, preferring the name "Change Work Order". Exclude templates wrapped in `TECHCOMPLETED` / `CANCELBUSINESSCOMPLETED`.
- Tests: update `src/test/WorkOrderChangePayload.test.ts` to use the real saved template (`anzzl: 0`) and order 295's live reply, and assert that the result equals the Postman body exactly (including `anzzl: 2`). Add a test that Save never picks the Technical Completion or Cancel Business Complete settings.
