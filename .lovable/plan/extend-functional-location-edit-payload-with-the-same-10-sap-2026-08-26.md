# Extend Functional Location Edit Payload with the Same 10 SAP Keys

Bring the Change (PUT) payload to parity with the Create payload so the `{ "CHANGE": { ... } }` body carries all 24 technical keys from the reference table.

## Keys added inside CHANGE

Appended after `TPLMA`, in reference order:

```text
ACQUISVAL   Acquisition Value
CONSTYEAR   Year of construction
ABCINDIC    ABC Indicator
SORTFIELD   Sort Field
PLANGROUP   Planner Group
CATPROFILE  Catalog Profile
READ_CRDAT  Created on date (sent empty)
POSNR       Position in superior FL
EQINSTALL   Installation allowed ("X" / "")
EQUIPMENT   Equipment number
```

The existing 14 keys keep their current values and behaviour, and the wrapping `CHANGE` object stays as-is.

## Technical notes

- `src/lib/sapFunctionalLocationChange.ts`: extend `CHANGE_FUNCTIONAL_LOCATION_FIELDS` with the 10 new keys; in `normalizeChangeFunctionalLocationPayload`, keep `TPLNR`/`START_FROM` special cases and accept alternate source keys for the new fields (`ABCKZ`, `EQFNR`, `INGRP`, `RBNR`, `ERDAT`, `IEQUI`, `EQUNR`) so any caller shape maps correctly; `READ_CRDAT` normalized through the existing date helper.
- `src/pages/CreateFunctionalLocation.tsx`: add the same 10 keys to the edit branch of the payload, reusing the state already on the form (`acquisitionValue`, `constructionYear`, `abcIndicator`, `sortField`, `plannerGroup`, `catalogProfile`, `positionInSuperior`, `installationAllowed` → `"X"`/`""`, `equipmentInstalled`), with `READ_CRDAT` empty.
- No UI/layout changes — the form fields already exist. Create/POST path, API Settings, and all other SAP endpoints untouched.
