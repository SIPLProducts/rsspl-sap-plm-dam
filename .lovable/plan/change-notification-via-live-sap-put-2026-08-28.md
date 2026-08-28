# Change Notification via live SAP (PUT)

Align the notification edit flow with the live DAM change contract and register the endpoint properly in API Settings.

## Endpoint

- `PUT /dam/notification/notification?sap-client=300` (same DAM host as GET/POST, Basic auth, through the middleware proxy)
- Host, client, credentials and proxy URL/secret keep inheriting from the active SAP System and Middleware Configuration — no endpoint-level overrides.

## 1. Payload contract

The edit flow currently sends an all-uppercase `CHANGE` object with an `ITEMS` array. The live API expects:

```text
CHANGE: {
  QMNUM (uppercase, plain number),
  qmart, qmtxt, tplnr, equnr, ingrp, iwerk, gewrk, swerk, msaus,
  qmnam, priok, qmdat (YYYYMMDD), mzeit (HHMMSS),
  strmn (YYYYMMDD), ltrmn (YYYYMMDD), ausvn (YYYYMMDD), auztv (HHMMSS),
  items: [ { qlfdpos, fetxt, otgrp, oteil, FEGRP, FECOD } ]
}
```

`src/lib/sapNotificationChange.ts` will:
- Normalize incoming keys (any casing) into the exact key set above, reusing the same date/time compaction helpers as the create flow.
- Keep `QMNUM` uppercase and send it as the plain notification number (no 12-digit zero padding, matching your sample).
- Send `msaus` as `1` / `""` from the Breakdown checkbox, `qlfdpos` unpadded, and `FEGRP` / `FECOD` capitalised.
- Keep values sourced from live SAP row + form state only; missing fields go out as `""`.

## 2. Response handling

Response: `[ { "MSGTXT": "Notification 10004156 updated successfully.", "NUMBER": "200", "STATUS": "TRUE" } ]`.

- Treat `STATUS = TRUE` / `NUMBER = 200` with an "updated successfully" message as success; anything else is a failure.
- Toasts show SAP's own `MSGTXT` — no hardcoded text. Request/response detail stays in the Network tab.

## 3. Create Notification screen (edit mode)

`src/pages/CreateNotification.tsx`:
- Build the change payload through the new normalizer; the pre-fetch of the live SAP row before update stays, so edits merge live values with form changes.
- Post-save navigation and the highlight of the updated notification in the list stay as-is.
- Create (POST) and Get (GET) flows untouched.

## 4. API Settings — Change Notification

Update the existing "Change Notification" entry and its database row:
- Method `PUT`, path `/dam/notification/notification?sap-client=300`, Auth `Basic`, no base URL / client / connection-mode override.
- Store the full field mapping (QMNUM, QMART, QMTXT, TPLNR, EQUNR, INGRP, IWERK, GEWRK, SWERK, MSAUS, QMNAM, PRIOK, QMDAT, MZEIT, STRMN, LTRMN, AUSVN, AUZTV, QLFDPOS, FETXT, OTGRP, OTEIL, FEGRP, FECOD, MSGTXT, NUMBER, STATUS).
- Save your sample `CHANGE` body as the body template and the sample array as the response preview so the Request/Response tabs render them dynamically.

## Notes

- The existing CSRF pre-fetch before the PUT is retained.
- No other SAP endpoint or screen is affected.
