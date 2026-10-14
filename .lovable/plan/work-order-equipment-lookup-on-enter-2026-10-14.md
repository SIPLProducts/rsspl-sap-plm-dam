# Work Order Equipment lookup on Enter

## Result
In Work Order Create and Edit, entering an Equipment Number and pressing Enter will fetch its related SAP data and populate the corresponding fields without changing the existing Save integrations.

## Changes
1. Connect the Equipment field to the active **Equipment Fetch In Work Order** POST configuration shown in your screenshot. Keep the host, SAP client, credentials and middleware managed through API Settings; do not embed the supplied address or example values in screen code.
2. Build the lookup request from that API's configured template, replacing only `AUTO.EQUNR` with the entered Equipment Number. Preserve the configured wrapper, casing and other fields. Do not use the existing Work Order detail GET or Create/Change endpoints for this lookup.
3. Populate values from the actual response:
   - `TPLNR` → Functional Location
   - `ARBPL` → Main Work Center
   - `INGRP` → Planner Group
   - `IWERK` → Planning Plant
   - `VAWRK` → Work Center Plant
   Match these to existing configured field aliases, including Change's alternative names. Show Work Center Plant in the corresponding responsibility area if it has no current visible control, without inventing a save mapping.
4. Show a compact loading state and clear errors beside Equipment. Ignore blank input, suppress repeated Enter requests while the same lookup is running, and prevent Enter from triggering Save.
5. Apply only returned fields. Preserve unrelated fields, tabs, Operations, Components and UI-only drafts. Reject stale responses after Equipment/order changes; preserve any destination field the user edits while the lookup is pending. Protect lookup results from the initial Edit detail load arriving late.

## Technical details
- Add an isolated Work Order Equipment lookup helper using the existing SAP configuration inheritance and proxy transport, retaining the established POST CSRF handling.
- Select only an active Equipment Fetch Work Order POST API in the current SAP environment. Missing or ambiguous configurations must produce a clear error rather than calling an unrelated API.
- Parse the supplied array response and supported response envelopes case-insensitively; reject SAP errors, malformed or empty results without clearing the form.
- Populate mapped fields through their existing form/configuration bindings. Unmapped reference values remain presentation-only and excluded from Save requests, consistent with the editable-reference-field rules.
- Keep Work Order Create/Change payload builders, selected order identity, existing GET detail loading and all other integrations unchanged.

## Verification
- Test exact configured request parity: `{ "AUTO": { "EQUNR": "<entered equipment>" } }`, with no sample Equipment Number or extra action keys.
- Test response mapping, alternate Change aliases, missing fields, failures, duplicate Enter, stale responses and edits made during loading.
- Check Create and Edit in the browser using controlled SAP responses: enter Equipment, press Enter, inspect populated fields, retain values across tabs, and verify mapped values in the existing Save requests while UI-only values remain excluded.
- Run Work Order and full regression tests, check screen diagnostics and narrow/wide layouts. Do not create or update live SAP records during verification.

## Limit
Fields unsupported by the existing Save API can display fetched values but cannot persist them in SAP until a supported mapping is provided; this integration will not add unsupported request keys.