# Work Order Operations: show Confirmation Number from CONF_NO

## Cause
The Confirmation Number column reads SAP keys in order RUECK, then CONF_NO. SAP's reply for the operation carries RUECK as 0 and the real number in CONF_NO (136009). The app takes the first key it finds (RUECK = 0), then hides the 0 — so the box is empty and CONF_NO is never reached.

## Fix
- For the Confirmation Number cell only, skip an all-zero value and move on to the next key, so CONF_NO (136009) shows on Display and Change.
- Still blank when every key is 0 or empty. Read-only, nothing sent to SAP changes, other columns unaffected.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: for read-only cells whose aliases include RUECK, pick the first alias whose value is not blank/all-zero (reuse `liveRowCellValue` per alias) instead of the first present key; `blankZeroConfirmation` stays as the final guard.
- Add a test in `src/test/` with an operation row `{ RUECK: 0, CONF_NO: 136009 }` expecting "136009", and `{ RUECK: 0, CONF_NO: 0 }` expecting blank.
