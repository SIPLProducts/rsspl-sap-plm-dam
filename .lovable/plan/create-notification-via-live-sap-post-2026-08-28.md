# Create Notification via live SAP (POST)

Wire the Create Notification screen to the live DAM notification POST endpoint using the exact payload contract you provided, and register the endpoint properly in API Settings.

## Endpoint

- `POST /dam/notification/notification?sap-client=300` (same DAM host as the GET, Basic auth, via the local middleware proxy)
- Host, client, credentials and proxy URL/secret keep inheriting from the active SAP System + Middleware Configuration — no endpoint-level overrides.

## 1. Payload contract change

The current create payload uses UPPERCASE keys, an `ITEMS` array and dashed dates (`2025-03-17`). The live API expects **lowercase** keys, an `items` array and compact SAP formats.

Target body:

```text
qmart, qmtxt, tplnr, equnr, ingrp, iwerk, gewrk, swerk, msaus,
qmnam, priok, qmdat (YYYYMMDD), mzeit (HHMMSS),
strmn (YYYYMMDD), ltrmn (YYYYMMDD), ausvn (YYYYMMDD), auztv (HHMMSS),
items: [ { qlfdpos, fetxt, otgrp, oteil, FEGRP, FECOD } ]
```

`src/lib/sapNotificationCreate.ts` will:
- Normalize any incoming form/template keys (upper or lower case) to the lowercase key set above, dropping `CHANGE` / `QMNUM`.
- Convert dates to `YYYYMMDD` and times to `HHMMSS` (strip `-` and `:`), leaving blanks blank.
- Send `msaus` from the Breakdown checkbox, `qlfdpos` unpadded (`"1"`), and keep `FEGRP` / `FECOD` capitalised exactly as the reference shows.
- Never invent values: every field comes from form state; missing fields go out as `""`.

## 2. Response handling

Response is an array such as
`[ { "MSGTXT": "Notification 10004156 created successfully.", "NUMBER": "200", "STATUS": "TRUE" } ]`.

- Treat `STATUS = TRUE` / `NUMBER = 200` plus a "created successfully" `MSGTXT` as success; anything else is an error.
- Extract the notification number from `MSGTXT` and pass it to the Notifications list for the highlight behaviour (existing logic).
- Success and failure toasts show SAP's own `MSGTXT` — no hardcoded messages. Technical request/response stay in the Network tab only.

## 3. API Settings — Create Notification

Update the existing "Create Notification" entry (id 6) and its database row:
- Method `POST`, path `/dam/notification/notification?sap-client=300`, Auth `Basic`, no base_url / sap_client / connection_mode override.
- Store the full field mapping from the reference tables (QMNUM, QMART, QMTXT, TPLNR, EQUNR, INGRP, IWERK, GEWRK, SWERK, MSAUS, QMNAM, PRIOK, QMDAT, MZEIT, STRMN, LTRMN, AUSVN, AUZTV, QLFDPOS, FETXT, OTGRP, OTEIL, FEGRP, FECOD, MSGTXT, NUMBER, STATUS) with the descriptions/data types shown.
- Save your sample request body as the body template and the sample array as the response preview, so the Request/Response tabs render them dynamically.

## 4. Create Notification screen

`src/pages/CreateNotification.tsx`:
- Build the create payload from form state through the new normalizer (edit/PUT flow untouched).
- Drop the hardcoded sample seed values for new notifications (form starts blank except date/time defaults from the browser clock).
- Keep Scan QR, validation, and post-save navigation to the Notifications list as-is.

## Notes

- Change Notification (PUT), Get Notifications (GET) and all other SAP endpoints stay untouched.
