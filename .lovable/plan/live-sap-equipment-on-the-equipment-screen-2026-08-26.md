# Live SAP Equipment on the Equipment screen

Wire the Equipment screen to the DAM SAP equipment API (`/dam/ie01/create?sap-client=300`, GET) and drop the static equipment records.

## What changes

1. **API Settings — Display Equipment endpoint**
   - Update the seeded "Get Equipment" entry so its path/description matches the DAM API (`/dam/ie01/create?sap-client=300`, GET, Basic auth) instead of the generic OData path, with the sample response from the SAP payload stored as the response preview and the field list populated with the returned keys.
   - Host, credentials, proxy URL and secret keep inheriting from the active SAP System + Middleware Configuration (no hardcoding).

2. **New helper `src/lib/sapEquipment.ts`** (mirrors `sapFunctionalLocations.ts`)
   - Refresh configs/systems/middleware, resolve the active GET Equipment endpoint, call it through the proxy, and normalize rows.
   - Field mapping from the SAP response: `EQUNR`, `KTX01`, `EQART`, `EQTYP`, `HERST`, `SWERK`, `IWERK`, `TPLNR`, `LGWID`, `KOSTL`, `STORT`, `WARRANTY_START`/`WARRANTY_END`, `ANSDT`/`DATAB`, `BAUJJ`/`BAUMM`, `STTXT`.
   - Sanitize SAP null dates (`0000-00-00`) to empty so warranty badges and date parsing stay safe.
   - Map `STTXT` (e.g. `AVLB`) to the app's status values, defaulting to `ACTIVE`.

3. **Equipment screen (`src/pages/EquipmentPage.tsx`)**
   - Start from an empty list; remove the `mockEquipment` import and every fallback to it.
   - On load, fetch from SAP via the new helper; show a loading state, an error/empty state with a Retry action, and no silent mock substitution.
   - Charts, filters, table, QR dialog and warranty logic keep working off the live list unchanged.

## Out of scope

Create/Change Equipment payloads, other screens, and all other configured APIs stay exactly as they are.
