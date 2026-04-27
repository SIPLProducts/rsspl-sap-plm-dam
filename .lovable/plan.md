I found the main problem: the request being sent from the Create Notification flow is using the update/change payload and method.

The network log shows this exact request while you were on `/notifications/create`:

```text
method: PUT
body: { CHANGE: { QMNUM: "000010001164", ... } }
SAP response: "Notification 10001164 updated successfully"
```

So SAP is not creating a new notification. It is updating the existing notification `10001164`, which is why the same number appears again and again.

Plan:

1. Separate Create Notification from Change Notification
   - Add a dedicated create-notification payload helper, similar to the work order create helper.
   - Create mode will never include `CHANGE` and never include `QMNUM`.
   - Edit mode will continue using `CHANGE` + `QMNUM`.

2. Bind Create Notification to the API Settings create payload
   - Store the successful API Settings payload for `Create Notification` when its test succeeds.
   - On `/notifications/create`, load that saved create template as the base.
   - Override only the current UI fields at click-time:
     - `QMART`, `QMTXT`, `TPLNR`, `EQUNR`, `INGRP`, `IWERK`, `GEWRK`, `SWERK`, `MSAUS`, `QMNAM`, `PRIOK`, dates/times, and `ITEMS`.
   - Ensure no stale `QMNUM` or `CHANGE.QMNUM` can leak into a new create request.

3. Fix API config matching so Create does not pick Change API
   - Update create-mode lookup to select a real `Create Notification` config only.
   - If the active config method is `PUT` or the payload contains `CHANGE`, show a clear error instead of sending an update request.
   - Prefer POST create configs and reject change/update configs for creation.

4. Capture latest UI values at Save click-time
   - Add refs for notification form fields and items, like the work order fix.
   - Build the payload from those refs during `handleSave`, so edited text/dates/items are not stale.

5. Add safe retry logic for create notification
   - Retry only transient failures: network error, 408, 429, or 500+.
   - Do not retry SAP business success/failure responses with status 200, to avoid duplicate notifications.

6. Fix the “829 only getting again and again” list issue
   - Improve notification list handling after creation:
     - Show the newly created notification immediately from the create response/route state.
     - If SAP GET returns a fixed/limited page, keep the newly created item at the top until the backend list contains it.
     - Show the real loaded count from SAP, and avoid implying it is the full SAP total when the API only returns a limited set.

Technical details:

- Modify `src/pages/CreateNotification.tsx`.
- Add/extend notification create helper logic in `src/lib`, likely `src/lib/sapNotificationCreate.ts` or inside the existing notification helper.
- Modify `src/pages/SapIntegration.tsx` so successful Create Notification API tests save the create template separately from Change Notification.
- Modify `src/pages/Notifications.tsx` to preserve the just-created notification at the top even if GET list is delayed/limited.
- No database changes are needed.