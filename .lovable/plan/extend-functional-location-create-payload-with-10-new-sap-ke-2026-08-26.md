# Extend Functional Location Create Payload with 10 New SAP Keys

Send the full SAP field set on the Create Functional Location POST, using the technical keys from the reference table, and wire the form fields that already exist on screen into the correct keys.

## New keys added to the create payload

Appended after `TPLMA`, in the reference order:

```text
ACQUISVAL   Acquisition Value        (new form field)
CONSTYEAR   Year of construction     (new form field)
ABCINDIC    ABC Indicator            (existing field on screen)
SORTFIELD   Sort Field               (existing field on screen)
PLANGROUP   Planner Group            (new form field)
CATPROFILE  Catalog Profile          (existing field on screen)
READ_CRDAT  Created on date          (sent empty)
POSNR       Position in Superior FL  (existing field on screen)
EQINSTALL   Installation Allowed     (existing checkbox -> "X" / "")
EQUIPMENT   Equipment Installed      (existing field on screen)
```

All 14 current keys (`TPLNR` … `TPLMA`) keep their exact present behaviour and values.

## Form additions

Three new single-column inputs on the Location Details card, placed to follow the reference hierarchy:

- Acquisition Value (ACQUISVAL) — after Start-up Date
- Year of Construction (CONSTYEAR) — after Acquisition Value
- Planner Group (PLANGROUP) — after Maintenance Planning Plant

Each is optional, pre-filled in edit mode when the loaded SAP row carries a matching key.

## Technical notes

- `src/lib/sapFunctionalLocationCreate.ts`: extend `normalizeCreateFunctionalLocationPayload` with the 10 new keys (all passed through the existing `text()` trim helper, `READ_CRDAT` normalized as a date-like string) and update the sample payload constant to match the new shape.
- `src/pages/CreateFunctionalLocation.tsx`: add state for `acquisitionValue`, `constructionYear`, `plannerGroup`; map them in `applyLocationToForm` via `pick()`; add the three inputs; extend the create POST body with the 10 keys, converting the Installation Allowed checkbox to `"X"` / `""` for `EQINSTALL`.
- The edit/PUT `{ CHANGE: { ... } }` payload and `sapFunctionalLocationChange.ts` stay unchanged — this request covers the Create payload only.
- No changes to API Settings, the Functional Locations list, or any other SAP endpoint.
