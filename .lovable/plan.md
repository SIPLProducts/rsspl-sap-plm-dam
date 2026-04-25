Plan to fix Change Notification edit/update

Root cause to address
- The API Settings test and the Edit Notification save flow are not using one shared request builder.
- The edit screen is rebuilding the payload from form state and sending it separately. SAP is returning `Data is not available`, meaning the Change API is receiving a request it cannot match to an updateable SAP notification.
- API Settings can work because its test body/method is accepted, but the edit page request can drift from that working request.

Implementation plan

1. Make one shared SAP Change Notification caller
- Create/reuse a single helper for Change Notification requests.
- Both places will use it:
  - SAP Integration > API Settings > Test
  - Notification edit screen > Save
- This guarantees the edit screen sends the same method, endpoint, headers, CSRF token, cookie, proxy URL, proxy secret, and body format as the working API Settings test.

2. Fix edit payload generation
- Before saving, load the live notification row from the configured GET Notifications API.
- Keep the exact SAP notification number from GET (`QMNUM`) and use that in the Change payload.
- Merge user-edited fields into the live SAP row instead of replacing missing fields with current/default form values.
- Preserve existing SAP values for fields the user did not edit, including:
  - `TPLNR`, `EQUNR`, `INGRP`, `IWERK`, `GEWRK`, `SWERK`
  - `MSAUS`, `QMNAM`, `PRIOK`
  - `QMDAT`, `MZEIT`, `STRMN`, `LTRMN`, `AUSVN`, `AUZTV`
  - `ITEMS` fields like `QLFDPOS`, `OTGRP`, `OTEIL`, `FEGRP`, `FECOD`
- Send the final body in your IW22 structure:
  ```text
  {
    "CHANGE": {
      "QMNUM": "000010000447",
      "QMTXT": "updated text",
      ...,
      "ITEMS": [...]
    }
  }
  ```

3. Stop false success and show real SAP result
- Treat these SAP responses as failures:
  - `Data is not available`
  - `STATUS: "FALSE"`
  - any message containing error/failure text
- Show a clear message with the notification number, method, and endpoint used so it is easy to identify configuration/data issues.

4. Verify update through GET API after save
- After Change Notification returns success, call the configured GET Notifications API.
- Find the same `QMNUM` in GET response.
- Confirm that `QMTXT` and other edited fields now match the submitted values.
- Only then show success and navigate back to Notifications.
- The Notifications list will reload from GET API, so the changed data displayed will be the real SAP backend data, not local UI cache.

5. Remove remaining local/demo fallback from edit flow
- Do not edit locally stored demo notifications as if they are SAP records.
- If a notification is not found in the live GET API, block the update and explain that the record is not available in SAP.

Technical files to update
- `src/pages/CreateNotification.tsx`
  - Replace the current edit-save request logic with the shared Change Notification caller.
  - Merge live SAP row + user edits into the IW22 payload.
  - Verify via GET before success.
- `src/pages/SapIntegration.tsx`
  - Use the same shared caller in API Settings Test so test/edit cannot behave differently.
- `src/lib/sapConfig.ts` or a new SAP notification helper file
  - Add shared CSRF, cookie, proxy request, response parsing, and verification utilities.

No database/backend schema changes are needed.