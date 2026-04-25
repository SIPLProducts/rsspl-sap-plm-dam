Plan to complete the Notification Change (IW22) integration

1. Update the edit-save payload to match your SAP Change API exactly
   - For edit mode, send the request body as:
     ```text
     {
       "CHANGE": {
         "QMNUM": "000010000447",
         "QMTXT": "...",
         "TPLNR": "...",
         "EQUNR": "...",
         "INGRP": "...",
         "IWERK": "...",
         "GEWRK": "...",
         "SWERK": "...",
         "MSAUS": "X",
         "QMNAM": "...",
         "PRIOK": "...",
         "QMDAT": "YYYY-MM-DD",
         "MZEIT": "00:00:00",
         "STRMN": "YYYY-MM-DD",
         "LTRMN": "YYYY-MM-DD",
         "AUSVN": "",
         "AUZTV": "",
         "ITEMS": [...]
       }
     }
     ```
   - Remove the extra root-level `QMNUM` currently being sent outside `CHANGE`.
   - Remove `QMART` from the change payload unless it is needed elsewhere, because your provided IW22 body does not include it.

2. Ensure the app finds the configured API named “Change Notification”
   - Keep edit mode mapped to the active API config named `Change Notification`.
   - Use that config’s method, endpoint, credentials, proxy URL, and proxy secret.
   - Preserve CSRF token fetch before sending the change request, since SAP write APIs usually require it.

3. Improve response handling for your SAP response format
   - Parse array responses like:
     ```text
     [{ "MSGTXT": "Notification 10000447 updated successfully", "NUMBER": "200", "STATUS": "TRUE" }]
     ```
   - Treat `STATUS: "TRUE"` and HTTP 2xx as success.
   - Show the SAP message text directly in the success toast.
   - Treat `STATUS: "FALSE"` or non-2xx responses as an error and show the SAP message/body.

4. Refresh the notification list after update
   - Save the updated record locally as an immediate fallback/cache.
   - Navigate back to `/notifications` with a success state/query so the updated notification is highlighted.
   - The notification list will then reload using the configured GET Notification API and show SAP’s latest data.

5. Validate the edit screen data mapping
   - Confirm the form fields map to your IW22 fields:
     - Description → `QMTXT`
     - Functional Location → `TPLNR`
     - Equipment → `EQUNR`
     - Planner Group → `INGRP`
     - Planning Plant → `IWERK`
     - Work Centre → `GEWRK`
     - Maintenance Plant → `SWERK`
     - Breakdown → `MSAUS`
     - Reported By → `QMNAM`
     - Priority → `PRIOK`
     - Dates/times → `QMDAT`, `MZEIT`, `STRMN`, `LTRMN`, `AUSVN`, `AUZTV`
     - Item rows → `ITEMS`

Technical files to change
- `src/pages/CreateNotification.tsx`
  - Adjust edit-mode payload builder.
  - Adjust SAP response success/error parsing.
  - Improve navigation state after update.
- No database or backend schema changes are needed.