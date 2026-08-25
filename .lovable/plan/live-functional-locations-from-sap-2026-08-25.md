# Live Functional Locations from SAP

Wire the Display Functional Locations SAP endpoint into API Settings and make the Functional Locations screen show only live SAP data.

## Current state (verified)

- An API config `Display Functional Locations` (GET, system `DEV`, path `/dam/func_location/funloc?sap-client=300`) already exists, but its Base URL is still the placeholder `https://sap-server:8000`.
- The `sap_systems` table has **no rows**, so nothing supplies the real host — every call would go to the placeholder host.
- Middleware settings are configured (Via Proxy Server, ngrok URL, port 3009).
- The Functional Locations page already calls SAP on load, but falls back to mock records on any failure, so static rows keep appearing.

## What will change

1. **SAP system record** — create the `DEV` system with Base URL `http://10.150.1.23:8001`, SAP client `300`, marked active, so all endpoints inherit the real host (switchable later from the SAP Systems tab, no code change).
2. **API config** — point `Display Functional Locations` at the DEV system (clear the placeholder Base URL so it inherits), method GET, status Active.
3. **Response mapping** — the response is a flat JSON array with SAP field names (`TPLNR`, `KTX01`, `EQART`, `FLTYP`, `TPLKZ`, `START_FROM`, `IWERK`, `SWERK`, `STORT`, `BEBER`, `LGWID`, `KOSTL`, `BUKRS`, `TPLMA`). The existing normalizer already covers these keys; it will be verified against this exact payload and gaps filled. No values hardcoded.
4. **Functional Locations screen** — remove the mock/static dataset entirely:
   - fetch from SAP on every screen open,
   - loading state while in flight,
   - clear error state with a Retry action when SAP fails (no silent mock fallback),
   - empty state when SAP returns zero rows,
   - filters, charts, counts and the table all derive from the live response.
5. **Debuggability** — the request goes through the middleware proxy via `fetch`, so it appears in the browser Network tab with the request payload and SAP response body; console logging of the resolved URL/status stays.

## Notes

- Latitude / Longitude / Altitude are not in the SAP payload, so those columns will render blank (and the Map link hides) until SAP returns them.
- No other API configs, screens, navigation or middleware behaviour are touched.
