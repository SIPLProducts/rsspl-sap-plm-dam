# Fix "Notification could not be refreshed from SAP" in Change and Display

## What is happening
When you open a notification in Change or Display, the app asks SAP for its details using the **Fetch Notification** setting (sends `{"QMNUM":"110000000615"}`). That setting is saved correctly.
The message appears when SAP's reply does not contain a row the app recognises as notification 110000000615. Today the app only looks for the number in three reply shapes: a plain list, a list under `data`, or a single flat record. If SAP wraps the details another way (e.g. under `HEADER`, `NOTIFICATION`, `RESULT`, or uses another number key such as `NOTIF_NO`), the app says "not found" even though SAP sent the data. Then all boxes stay empty, as in your screenshot.

The exact cause is not confirmed yet, because SAP is only reachable from your network, not from here.

## Plan
1. **Confirm the cause**: open the notification once and read the real SAP reply for 110000000615 (from the browser's network log or the middleware log). If SAP itself says the notification does not exist, it is a data issue, not the app, and I'll tell you.
2. **Read the reply SAP actually sends**: let the detail reader also find the notification inside one level of a known wrapper (`HEADER`, `NOTIFICATION`, `RESULT`, `DATA`, `ET_*`), and match the number from `QMNUM`, `NOTIF_NO` or `NOTIFICATION_NUMBER`, with or without leading zeros. Items, Causes, Tasks and Activities next to the header are picked up as today.
3. **Clearer message**: when it still fails, say whether SAP answered with an error message (show SAP's own text) or with an empty reply, instead of always "not found".
4. Add a small test with the real reply shape so it stays fixed.

Nothing changes in what is sent to SAP, in Save, or in any other screen.

## Technical details
- `src/lib/sapNotificationFetch.ts` `parseNotificationFetchReply`: bounded envelope unwrapping + ID alias list; `fetchNotificationDetail` surfaces SAP `MESSAGE`/`MSGTXT` in `reason`.
- Test in `src/test/` using the captured reply.
