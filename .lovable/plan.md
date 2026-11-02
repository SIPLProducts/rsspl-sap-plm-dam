# Work Order Change: SAP says "updated successfully" but nothing changes

## What the middleware log shows
- The app's Save sends a PUT to `/dam/workorder/order`. It has the same keys, order and values as the Postman body saved earlier. The only difference is your new description, `"text": "TEIWE 12345678"`.
- The app adds nothing and drops nothing. User, client 300 and address are also the same as Postman.
- The order's SAP status has changed since the earlier tests. It used to be `CRTD PRC ...`, and it is now **`PRC CSER SSAP MANC SETC TECO JBFI`**. **TECO** means the order is **Technically Completed**.
- In SAP, a technically completed order is locked against most header and operation changes. SAP's change program can still reply "updated successfully" while leaving the description as it was. That matches what you see: the success message appears, but the order comes back as `TEIWE 1234`.

So this looks like SAP refusing the change because the order is TECO, not the app sending the wrong data. This is not confirmed yet. The pasted log was cut off before SAP's reply to the PUT.

## Step 1: confirm with you (no app change)
- In Postman, send the same PUT for 210000000295 with `"text": "TEIWE 12345678"`. Then run the Postman GET for that order.
  - If KTEXT is still `TEIWE 1234`, Postman has the same result, so it's SAP (TECO). To edit, cancel the Technical Completion in IW32 (Order → Functions → Complete → Cancel technical completion), or test on an order that isn't TECO.
  - If Postman does change it, send me the middleware lines for the app's PUT from `SAP RESPONSE BODY` onward, plus the exact Postman body. I'll compare them line by line.

## Step 2: app improvements (stop false "success")
1. **Check after Save:** after SAP replies "updated successfully", read the order once more with the existing Work Order Ftech GET. Compare the fields you actually changed, such as Description.
   - If they now match, show the success message as today.
   - If SAP still has the old value, show a warning instead: "SAP replied 'updated successfully' but the order still shows the old value." The screen stays on the order with your edits kept.
   - Nothing is sent again automatically.
2. **TECO notice on Edit:** when the order's system status contains `TECO`, show a small note above Save: "This order is technically completed — SAP may not accept changes until technical completion is cancelled." Save stays available, and no rules are hardcoded.
3. Keep the Change payload, the API selection, the other Work Order actions and the middleware as they are.
4. Add tests:
   - a success reply plus an unchanged readback gives the warning, not the success message;
   - a success reply plus a changed readback gives the success message;
   - a status containing `TECO` shows the notice.

## Technical details
- `src/pages/CreateWorkOrder.tsx` `handleSave`: after the affirmative business result, call `fetchWorkOrderLookupData(order)`. Compare the touched edits from `collectChangeEdits()`, mapped through `CHANGE_WORK_ORDER_EDIT_ALIASES` / live keys (e.g. Description → KTEXT), case-insensitively and trimmed. If the readback fails, show the SAP message with "could not confirm" wording, not success.
- Put the pure comparison helper (`verifyChangeWorkOrderApplied`) in `src/lib/sapWorkOrderChange.ts` and test it next to `src/test/WorkOrderChangeEdits.test.ts`.
- The TECO note reads the live status text (`TXT04`) that is already loaded for the header.
