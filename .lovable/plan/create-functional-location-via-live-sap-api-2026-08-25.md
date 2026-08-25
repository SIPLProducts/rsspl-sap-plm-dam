# Create Functional Location via live SAP API

Wire the POST endpoint `http://10.150.1.23:8001/dam/func_location/funloc?sap-client=300` into API Settings and show the real SAP response on the Create Functional Location screen.

## Current state (verified)

- An API config `Create Functional Location` already exists: method POST, path `/dam/func_location/funloc?sap-client=300`, status Active — but its Base URL is still the placeholder `https://sap-server:8000`, its SAP system is empty, and it carries a leftover hardcoded body template with sample values (`SIPL-1233`, etc.).
- The active `DEV` SAP system row exists with Base URL `http://10.150.1.23:8001`, client `300`, so endpoints can inherit the real host.
- The create screen already calls this endpoint through the proxy and parses `MSGTXT` / `NUMBER` / `STATUS`, but only surfaces the result as a toast; the raw SAP response is not shown in the UI.
- The form fields are pre-seeded with hardcoded sample values (`PLAN-055`, `1710`, `Sample Description1`, ...).

## What will change

1. **API config (data only)** — clear the placeholder Base URL so it inherits the DEV host, set SAP system to `DEV`, module `Plant Maintenance`, keep method POST and status Active, and clear the stale body template so the payload is built from the form (no hardcoded values sent).
2. **Create screen** — start with empty fields instead of sample defaults (edit mode still loads live values from SAP), and keep the payload exactly the 14 SAP keys: `TPLNR, EQART, START_FROM (YYYYMMDD), IWERK, KTX01, SWERK, STORT, BEBER, LGWID, KOSTL, BUKRS, TPLKZ, FLTYP, TPLMA`.
3. **Dynamic SAP response panel** — after Save, render a result card on the screen showing the returned `MSGTXT`, `NUMBER`, `STATUS`, HTTP status, and the raw JSON body, driven entirely by the response (success and error styling from `STATUS`/`NUMBER`, nothing hardcoded). Toast behaviour stays; navigation away happens only after the user closes/acknowledges, so the response stays visible.
4. **Network visibility** — the request keeps going through the middleware proxy via `fetch`, so payload and SAP response appear in the browser Network tab.

## Notes

- Only the `Create Functional Location` config row and the create screen are touched. Display Functional Locations, Change, notifications and all other APIs, screens and navigation stay as they are.
