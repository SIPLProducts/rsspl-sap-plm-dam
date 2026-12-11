# Fix "ORDER and OPERATION are mandatory" on Cancel Selected

## What we know
- The message is SAP's own reply to the Cancel Selected request (order 210000000341, line 136303 / 2 under operation 0030).
- The saved "CANCEL CONFIRMATION In Order Confirmation" API in settings has the correct shape (ACTION, ORDER, REASON, CONFIRMATIONS[OPERATION, COUNTER]).
- In the app's code the request is built as `{ACTION:"CANCEL_CONFIRMATION", ORDER, REASON, CONFIRMATIONS:[{OPERATION:"0030", COUNTER:"2"}]}`, which matches your Postman sample. So the cause is not yet confirmed — the request is either changed on the way to SAP, or SAP needs a value we don't send.

## Steps
1. Find the real cause first: reproduce Cancel Selected for 210000000341 / 0030 / 2 and record the exact body that reaches the middleware (its request log) next to the Postman request that works. Check three suspects:
   - the body is dropped or altered on the way for this PUT (for example by the CSRF token step, which turns the first call into a token read);
   - the operation number is lost for some rows (lines read their operation from the operation row above them);
   - SAP needs extra fields on each line (for example the confirmation number RUECK, or operation also at the top level).
2. Fix only the cause that step 1 shows, keeping the request exactly in your Postman shape.
3. Show SAP's message together with the order/operation that was sent, so a future failure is easy to read.
4. Add a small automatic check that a selected line always sends its own operation and counter, and confirm Cancel Selected in the browser with a test SAP reply.

Nothing else changes: Display, Actual Data, the cancel list read and the older Mass Cancel stay as they are.

## Technical details
- Files: `src/pages/OrderConfirmationCancel.tsx` (line building, `g.op`), `src/lib/sapOrderConfirmation.ts` (`buildCancelConfirmationPayload`), transport in `src/lib/sapConfig.ts` (`sendSapViaProxy` CSRF prefetch for PUT).
- Live SAP check needs your middleware running; I will ask you to press Cancel Selected once on a test line if logs are needed.
