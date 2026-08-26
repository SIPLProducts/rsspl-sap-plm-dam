# Change Equipment via live SAP PUT

Wire the Equipment Edit screen to `PUT /dam/ie01/create?sap-client=300` with the full 29-key `CHANGE` payload from the reference, and drive the on-screen result from the actual SAP response.

## What changes

1. **API Settings — Change Equipment endpoint**
   - Point the seeded `Change Equipment` config at path `/dam/ie01/create?sap-client=300`, method PUT, Basic auth, Active, module Plant Maintenance, inheriting host/client from the active SAP system and proxy from Middleware Configuration (no endpoint-level base URL / client overrides).
   - Store the reference field list and the sample response `[{ "MSGTXT": "...", "NUMBER": "200", "MSG_TYPE": "" }]` as the response preview so it is testable from the Request tab.

2. **Change payload (`src/lib/sapEquipmentChange.ts`)**
   - Replace the current 18-key body with exactly the reference key set inside `CHANGE`:
     EQUNR, EQTYP, KTX01, EQART, START_FROM, ACQDATE, ACQUISVAL, HERST, MANMODEL, MANSERNO, BAUJJ, BAUMM, WARRANTY_START, WARRANTY_END, SWERK, STORT, ABCINDIC, SORTFIELD, COMP_CODE, ASSET_NO, LGWID, KOSTL, IWERK, TPLNR, PLANGROUP, CATPROFILE, READ_SUPEQ, TECHID, INST_POS.
   - Every key always present; missing values sent as empty strings; dates normalized to `YYYYMMDD`. Remove the hardcoded sample-payload fallback and the localStorage working-template seeding so nothing static reaches SAP.
   - Response reader: parse the array's `MSGTXT` / `NUMBER` / `MSG_TYPE`, treat `NUMBER: "200"` or `MSG_TYPE: "S"` or an "updated successfully" message as success (SAP returns an empty `MSG_TYPE` here), and extract the equipment number from `MSGTXT`.

3. **Equipment Edit screen (`src/pages/CreateEquipment.tsx`)**
   - Edit-mode save builds the full key set from the existing form fields (category, object type, description, start-up/acquisition/warranty dates, manufacturer, model, serial, construction year/month, plants, location, ABC indicator, sort field, company code, asset, work center, cost center, functional location, planner group, catalog profile, superior equipment, technical ident, position).
   - Drop the CSRF pre-fetch for this call (same as Create Equipment, which works without it).
   - Feedback comes from the real SAP response: success toast with SAP's `MSGTXT` then navigate back to the Equipment list; SAP errors surface the SAP message. Payload and response stay out of the UI, visible in the browser Network tab per the existing convention.

## Untouched

Create Equipment (POST), Get Equipment (GET display) and every functional-location API, screen and navigation stay exactly as they are.
