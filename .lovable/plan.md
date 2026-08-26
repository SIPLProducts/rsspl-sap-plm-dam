# Equipment Create via live SAP POST

Wire the Create Equipment screen to the DAM SAP endpoint `/dam/ie01/create?sap-client=300` (POST) and register that endpoint in API Settings, using the SAP response dynamically. No static data, no changes to the existing Get/Change Equipment flows.

## What changes

1. **API Settings — new "Create Equipment" endpoint (POST)**
   - Seeded entry: path `/dam/ie01/create?sap-client=300`, method POST, Basic auth, Active, inheriting host/credentials from the active SAP system and proxy from Middleware Configuration.
   - Field mappings for all 26 payload keys and the sample response stored as the response preview, so it is testable from the Request tab.

2. **New helper `src/lib/sapEquipmentCreate.ts`**
   - Canonical field list and sample payload exactly as provided (EQART, KTX01, EQTYP, START_FROM, WARRANTY_START, WARRANTY_END, ACQDATE, ACQUISVAL, HERST, MANMODEL, MANSERNO, BAUJJ, BAUMM, SWERK, STORT, ABCINDIC, SORTFIELD, COMP_CODE, KOSTL, IWERK, PLANGROUP, CATPROFILE, ASSET_NO, TPLNR, READ_SUPEQ, INST_POS).
   - `normalizeCreateEquipmentPayload` — flat body (no wrapper), every key always present, missing values sent as empty strings, dates normalized to `YYYYMMDD`.
   - `callCreateEquipment` — sends via the existing proxy path, no CSRF preflight (same approach that works for Change Equipment).
   - Response reader that parses `[{ MSGTXT, NUMBER, MSG_TYPE }]`, treats `MSG_TYPE: "S"` / `NUMBER: "200"` as success, and extracts the new equipment number from `MSGTXT` ("Equipment 20000658 created successfully.").

3. **Create Equipment screen (`src/pages/CreateEquipment.tsx`)**
   - Create-mode save builds the full 26-key payload from the existing form fields (Description, Object Type, Category, Start-up/Acquisition/Warranty dates, Manufacturer, Model, Serial, Construction Year/Month, Plants, ABC Indicator, Sort Field, Company Code, Cost Center, Planner Group, Catalog Profile, Asset, Functional Location, Superior Equipment, Position).
   - On success, the returned equipment number fills the Equipment Number field, a toast shows the SAP `MSGTXT`, then navigation back to the Equipment list; SAP errors surface the SAP message.
   - Payload and response stay out of the UI — visible only in the browser Network tab, per the existing convention.

## Untouched
Change Equipment (PUT/CHANGE wrapper), Get Equipment display, and all functional-location APIs stay exactly as they are.
