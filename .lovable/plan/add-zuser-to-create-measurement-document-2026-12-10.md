# Add ZUSER to Create Measurement Document

## What changes
When a Measuring Document is created, the request sent to SAP gets one extra field, `ZUSER`, filled with the ID of the user currently logged in to the app. All other fields (POINT, PSORT, SHORT_TEXT, RECDC, READING_AFTER_ACTION), the API address, success rules and screens stay exactly as they are.

## Where the user ID comes from
The same source Gate Pass already uses for its USERID: the SAP user of the current login session, falling back to the SAP username of the active SAP System. Nothing is hardcoded. If neither exists, ZUSER is sent blank rather than blocking the save.

## Technical details
- `src/lib/sapMeasuringDocumentCreate.ts`: in `buildMeasuringDocumentPayload`, add `set('ZUSER', gatePassUserId(config))` (reuse the existing helper from `sapGatePass.ts`, key matched case-insensitively against the template). Add `ZUSER: ''` to the default body template for newly seeded configs only; saved configs are not rewritten.
- Test: payload contains the session user as ZUSER, existing fields unchanged; no hardcoded ID.
