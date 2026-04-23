

## Bind Create Equipment Screen to SAP API

Wire the existing Create Equipment screen to the live SAP backend via the Render proxy, mirroring the pattern already used by Create Notification.

### SAP Payload Mapping

The form fields will be mapped to the SAP equipment payload as follows:

| SAP Field | Form Field | Sample |
|-----------|-----------|--------|
| `EQTYP` | Category | `M` |
| `KTX01` | Description | `Sample Equipment Descrip 11` |
| `EQART` | Object Type | `9300` |
| `HERST` | Manufacturer | `SHARVI` |
| `WARRANTY` | Warranty End Date | `2026-02-26` |
| `SWERK` | Maintenance Plant | `1710` |
| `STORT` | Storage Location | `YB_1707` |
| `LGWID` | Work Centre | `RES-0100` |
| `KOSTL` | Cost Centre | `17101101` |
| `IWERK` | Planning Plant | `1710` |
| `TPLNR` | Functional Location | `PLAN-04` |

### Changes

**1. `src/pages/CreateEquipment.tsx`**
- Pre-fill all form fields with the sample values above (for easy demo, matching the pattern used in Create Notification).
- Replace mock `handleSave` with a real SAP call:
  - Resolve config via `findActiveConfig('Create Equipment')` (POST).
  - Pre-fetch `X-CSRF-Token` via a GET call (per SAP conventions memory).
  - Build payload as the exact JSON shown above (no `CHANGE` wrapper — that's only for Notification updates).
  - Call `callSapViaProxy(config, payload)`.
  - On success: parse response, extract equipment number from `MSGTXT` if present (regex `/Equipment\s+(\d+)/i`), show toast, navigate to `/equipment`.
  - On error: show SAP error message via toast.
- Add a `saving` state with a `Loader2` spinner on the Save button (disabled while saving).
- Keep the QR code panel as-is — it will now use the real Equipment Number once SAP returns it (or the user-entered value during editing).

**2. SAP Integration page (`/sap-integration`)**
- No code change. The user must add an active API config named "Create Equipment" with method `POST` and the SAP equipment endpoint, same as the existing "Create Notification" config.

### Validation
- Required: Equipment Description (`KTX01`), Maintenance Plant (`SWERK`), Functional Location (`TPLNR`).
- Show toast error if any required field missing before calling SAP.

### Files Edited
- `src/pages/CreateEquipment.tsx`

