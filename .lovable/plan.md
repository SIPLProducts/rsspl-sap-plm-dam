# Add Six SAP Fields to the Functional Location Screen

Add ABC Indicator, Sort Field, Position in Superior FL, Installation Allowed, Equipment Installed, and Catalog Profile to the Create/Change Functional Location form, ordered to match the SAP reference layout. These are display/entry fields only — the SAP request payloads stay byte-identical to today.

## Field order on the form

Reordered to follow the reference hierarchy:

```text
Functional Location Label (TPLNR)
Description (KTX01)
Structure Indicator (TPLKZ)
Functional Location Category (FLTYP)
Start-up Date (START_FROM)
Maintenance Plant (SWERK)
ABC Indicator (ABCKZ)            <- new
Sort Field (EQFNR)               <- new
Company Code (BUKRS)
Cost Center (KOSTL)
Maintenance Planning Plant (IWERK)
Work Center (LGWID)
Type of Technical Object (EQART)
Superior Functional Location (TPLMA)
Position in Superior FL (POSNR)  <- new
Installation Allowed (IEQUI)     <- new
Equipment Installed (EQUNR)      <- new
Catalog Profile (RBNR)           <- new
File Attachment
```

Description keeps its full-width textarea and is placed directly after the label field.

## Behaviour

- Installation Allowed renders as a checkbox; the other five are text inputs.
- All six are pre-filled in edit mode when the loaded SAP row happens to carry matching keys; otherwise they stay blank.
- No validation changes — Location ID and Description remain the only required fields.

## Technical notes

- Single file touched: `src/pages/CreateFunctionalLocation.tsx`.
- Add local state hooks for the six values and map them in `applyLocationToForm` via the existing `pick()` helper (technical key plus a friendly alias each).
- The create POST body and the edit `{ CHANGE: { ... } }` PUT body are left unchanged — no new keys added.
- No changes to `sapFunctionalLocationCreate.ts`, `sapFunctionalLocationChange.ts`, `types/sap.ts`, API Settings, or the Functional Locations list screen.
