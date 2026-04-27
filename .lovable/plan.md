I found why API Settings works but the Create Notification screen can still fail: the screen builds its own payload from UI defaults and a saved template. Those defaults do not match your working payload exactly, and the saved template is only updated when the API Settings test succeeds. Also, items start empty on the screen, so the screen may send fallback/sample item data or missing item data differently from the payload you tested.

Plan:

1. Make Create Notification screen use your working payload shape exactly
   - Set the Create Notification defaults to match your successful payload:
     - `QMART: M1`
     - `QMTXT: Sample Test`
     - `INGRP: 920`
     - `QMNAM: Sandeep`
     - `PRIOK: 1`
     - `MSAUS: X`
     - dates/times and item fields as shown in your working API Settings payload.
   - Initialize the Items table with the working item row instead of empty items.

2. Strengthen payload building on `/notifications/create`
   - Build the final SAP request from the latest UI values at Save click-time.
   - Always include the full `ITEMS` array in the same format as your API Settings payload.
   - Never include `QMNUM` or `CHANGE` for create mode.
   - Force the create call to use the active `Create Notification` POST config only.

3. Persist the successful API Settings payload reliably
   - When the `Create Notification` API Settings test returns success (`STATUS: TRUE`, `NUMBER: 200`, or “created successfully”), save that tested request body as the create template.
   - The creation screen will load that saved template and override it with current form values only, so the screen follows the same working structure you tested.

4. Improve success/failure handling
   - Treat this response as success:
     ```json
     [{ "MSGTXT": "Notification 10001166 created successfully", "NUMBER": "200", "STATUS": "TRUE" }]
     ```
   - Extract `10001166` from `MSGTXT` and pass it to the Notifications list so the new notification appears immediately.
   - Keep retry only for transient network/server failures, not for SAP business responses.

5. Add debug visibility for this issue
   - Log the exact payload and config used by the Create Notification screen before sending.
   - If the screen payload differs from the saved API Settings payload, the console will clearly show the difference.

6. Fix the visible console warning on SAP Integration
   - Update the Badge component usage/wrapper so React no longer warns about refs being passed to a function component.

Files to update:
- `src/pages/CreateNotification.tsx`
- `src/lib/sapNotificationCreate.ts`
- `src/pages/SapIntegration.tsx`

No database changes are needed.