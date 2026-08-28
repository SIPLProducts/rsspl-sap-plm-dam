# Live SAP Notifications (GET)

Wire the Notifications screen to the live DAM notification API and register the endpoint properly in API Settings, with no static/demo fallback data.

## Endpoint

- URL: `http://10.150.1.23:8001/dam/notification/notification?sap-client=300` (GET, Basic auth, via local middleware proxy)
- Returns a flat JSON array of notification rows using technical SAP keys.

## 1. API Settings — "Get Notifications"

A config row already exists with the DAM path, but it carries endpoint-level overrides (`base_url`, `sap_client`, `connection_mode = VPN Tunnel`) and has no field mappings or response sample.

- Clear the endpoint-level `base_url`, `sap_client` and `connection_mode` so it inherits host/client/credentials from the active SAP System and the Middleware Configuration (same treatment already applied to Get Equipment).
- Store the full field mapping list from the reference tables: QMNUM, QMART, QMTXT, TPLNR, EQUNR, INGRP, IWERK, GEWRK, SWERK, MSAUS, QMNAM, PRIOK, QMDAT, MZEIT, STRMN, LTRMN, AUSVN, AUZTV, QLFDPOS, FETXT, OTGRP, OTEIL, FEGRP, FECOD, MSGTXT, NUMBER, STATUS (plus TXT04 / TXT30 status texts and AUFNR order number returned by the API).
- Save the provided sample array as the response preview.
- Mirror the same seed entry in the app's default config list so fresh environments get the DAM path instead of the old OData placeholder.

## 2. Notifications data layer

New helper `src/lib/sapNotifications.ts` following the existing `src/lib/sapEquipment.ts` pattern:

- Ensure configs / systems / middleware are loaded from the cloud before resolving the endpoint, then call the proxy.
- Extract rows from array, `d.results`, `value`, `results` or `data` shapes.
- Map every technical key to the internal `Notification` shape: number (QMNUM, leading zeros stripped), type (QMART), short text (QMTXT), functional location, equipment, planner group, planning/maintenance plant, work center (GEWRK, blank when `00000000`), breakdown flag (MSAUS = X), reporter (QMNAM), priority (PRIOK), dates/times (QMDAT, MZEIT, STRMN, LTRMN, AUSVN, AUZTV) with `0000-00-00` / `00:00:00` treated as blank, status text from TXT04/TXT30, and item detail from QLFDPOS, FETXT, OTGRP, OTEIL, FEGRP, FECOD.
- Return typed rows plus a readable error message when the middleware/SAP call fails.

## 3. Notifications screen

`src/pages/Notifications.tsx`:

- Replace the inline fetch + mapping block with the new helper.
- Remove all mock/demo fallbacks (`mockNotifications`, `getStoredNotifications`) from this screen; start with an empty list.
- Loading state (spinner row), empty state, and an error state with a Retry action — no silent switch to demo data.
- Keep existing filters, charts, pagination, edit/create navigation and the "newly created notification" highlight behaviour working off the live rows.

## Notes

- Filter dropdowns (status, priority, type, plant, equipment, functional location) continue to derive their options from the fetched rows, so nothing is hardcoded.
- Create/Change Notification flows and every other SAP endpoint stay untouched.
