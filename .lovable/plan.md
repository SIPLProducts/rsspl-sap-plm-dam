

## Bind Equipment Page to SAP GET API

Wire the Equipment list page to fetch live equipment from SAP via the Render proxy, mirroring the pattern already used by the Notifications page.

### Changes

**1. `src/pages/EquipmentPage.tsx`**
- Add `useEffect` to call `findActiveConfig('equipment', 'GET')` (with fallbacks: `'Get Equipment'`, `'equi'`, `'equnr'`) on mount.
- If no active GET config: keep `mockEquipment` as fallback and toast an info message ("No GET Equipment API configured").
- If config found: call `callSapViaProxy(config)`, parse the response, map SAP fields into the internal `Equipment` shape, and replace the table data.
- Add a `loading` state and a **Refresh** button next to "Create Equipment" (with `RefreshCw` / `Loader2` spinner), identical UX to Notifications.
- Add a `usingSap` indicator badge so the demo clearly shows live vs mock data.

**2. SAP → Internal Field Mapping**

A `mapSapToEquipment` helper will translate SAP fields to the `Equipment` type used by the table, charts, and filters:

| Internal Field | SAP Source (with fallbacks) |
|----------------|------------------------------|
| `EquipmentNumber` | `EQUNR` |
| `Description` | `KTX01` / `EQKTX` / `SHORTTEXT` |
| `ObjectType` | `EQART` |
| `Category` | `EQTYP` |
| `Manufacturer` | `HERST` |
| `MaintenancePlant` | `SWERK` |
| `PlanningPlant` | `IWERK` |
| `FunctionalLocation` | `TPLNR` |
| `WorkCentre` | `LGWID` / `ARBPL` |
| `CostCentre` | `KOSTL` |
| `StorageLocation` | `STORT` |
| `WarrantyEndDate` | `WARRANTY` / `GWLEN` |
| `ManufacturingDate` | `HERLD` / `INBDT` |
| `Status` | `STATUS` (defaults to `ACTIVE`) |

The mapper will also handle multiple response shapes (array, `d.results`, `data`, single object) — same defensive parsing as Notifications.

**3. Existing UI behavior preserved**
- Filters, charts (By Type / By Status / By Func. Location), summary cards, QR code modal, warranty badges — all stay as-is and recompute reactively from the new live data.
- Mock data remains as the fallback when no API config is active or the call fails.

**4. SAP Integration page (`/sap-integration`)**
- No code change. You will add an active **GET** API config with "equipment" (or "Get Equipment") in its name pointing to the SAP equipment list endpoint.

### Files Edited
- `src/pages/EquipmentPage.tsx`

### Note on response body
Your message mentions sharing the response body but I don't see it attached. The mapper above covers standard SAP field names (`EQUNR`, `KTX01`, etc. — same conventions as your POST payload). If your GET response uses different field names, share a sample and I'll adjust the mapping during implementation.

