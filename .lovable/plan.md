# Create Functional Location via live SAP API

Wire the POST endpoint `http://10.150.1.23:8001/dam/func_location/funloc?sap-client=300` into API Settings and show the real SAP response on the Create Functional Location screen.

## Current state (verified)

- The `Create Functional Location` API config exists (POST, `/dam/func_location/funloc?sap-client=300`, Active) and has now been pointed at the active `DEV` system (`http://10.150.1.23:8001`, client 300), with the placeholder Base URL and the stale sample body template cleared.
- The create screen already posts through the middleware proxy and parses `MSGTXT` / `NUMBER` / `STATUS`, but only shows a toast — the SAP response is not rendered on screen.
- The form fields are still pre-seeded with hardcoded sample values (`PLAN-055`, `1710`, `Sample Description1`, ...).

## What will change

1. **Create screen fields** — start blank in create mode (edit mode still loads live SAP values), labelled per the SAP technical-key table:
   TPLNR Functional Location Label, EQART Type of Technical Object, START_FROM Start-up Date, IWERK Maintenance Planning Plant, KTX01 Description, SWERK Maintenance Plant, STORT Asset Location, BEBER Plant Section, LGWID Work Center, KOSTL Cost Center, BUKRS Company Code, TPLKZ Structure Indicator, FLTYP Functional Location Category, TPLMA Superior Functional Location.
2. **Payload** — exactly those 14 keys, values taken from the form, `START_FROM` sent as `YYYYMMDD`. Nothing hardcoded.
3. **Dynamic SAP response panel** — after Save, a result card renders the returned `MSGTXT`, `NUMBER`, `STATUS` and HTTP status plus the raw JSON body, with success/error styling derived from the response. The screen stays put so the response remains visible; a "Back to list" action navigates away.
4. **Network visibility** — the call keeps going through the proxy via `fetch`, so request payload and SAP response appear in the browser Network tab.

## Notes

- Only the `Create Functional Location` config row and the create screen are touched. Display/Change functional locations, other APIs, screens and navigation are unchanged.
