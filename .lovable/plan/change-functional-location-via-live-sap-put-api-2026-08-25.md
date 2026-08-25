# Change Functional Location via live SAP PUT API

Wire the PUT endpoint `http://10.150.1.23:8001/dam/func_location/funloc?sap-client=300` to the Functional Location **Edit** screen and show the real SAP response dynamically.

## Current state (verified in the database and code)

- A `Change Functional Location` config exists (PUT, `/dam/func_location/funloc?sap-client=300`, Active) but is **not** pointed at the live DEV system: its Base URL is still the placeholder `https://sap-server:8000`, its SAP system is blank, its module is blank, and its Body template holds hardcoded sample values (`SIPL-1231`, `Test-P4`, `3750010101`, ...).
- The change helper builds the payload with `CHANGE.FUNCLOC` and falls back to a hardcoded sample payload (`PLAN-014`, `1710`, `YB_1707`, ...) whenever a field is empty — so static data can reach SAP.
- The edit screen sends `START_FROM` as `YYYY-MM-DD` and seeds the payload from a saved localStorage template, and it shows only a toast — no SAP response is rendered.

## What will change

1. **API config** — point `Change Functional Location` at the DEV system (`http://10.150.1.23:8001`, client 300), clear the placeholder Base URL, set module `Plant Maintenance`, and clear the hardcoded Body template so nothing static is sent.
2. **Payload** — exactly `{ "CHANGE": { TPLNR, EQART, START_FROM, IWERK, KTX01, SWERK, STORT, BEBER, LGWID, KOSTL, BUKRS, TPLKZ, FLTYP, TPLMA } }`, all values taken from the form only. Key becomes `TPLNR` (not `FUNCLOC`), `START_FROM` sent as `YYYYMMDD`, empty fields sent as empty strings. All sample-payload fallbacks and the localStorage template seeding are removed.
3. **Response handling** — parse the returned array's `MSGTXT` / `NUMBER` (`200` = success; `STATUS` still honoured if SAP sends it) and render it on the Edit screen in a dynamic result card: message, number, HTTP status, plus the raw JSON body, styled success/error from the actual response. The screen stays put so the response stays visible; a "Back to list" action navigates away.
4. **Edit form fields** — keep loading live SAP values for the record being edited; labels stay on the SAP technical keys (TPLNR, EQART, START_FROM, IWERK, KTX01, SWERK, STORT, BEBER, LGWID, KOSTL, BUKRS, TPLKZ, FLTYP, TPLMA).

## Notes

- Requests keep going through the middleware proxy, so payload and response also remain visible in the browser Network tab.
- Only the `Change Functional Location` config row, the change helper, and the edit path of the Create/Change Functional Location screen are touched. Create, Display, other APIs, screens and navigation are unchanged.

## Technical detail

- Files: `src/lib/sapFunctionalLocationChange.ts` (drop sample payload/fallbacks, `TPLNR` key, `YYYYMMDD` date), `src/pages/CreateFunctionalLocation.tsx` (edit-mode payload + response card).
- One data update to the `sap_api_configs` row for `Change Functional Location`.
