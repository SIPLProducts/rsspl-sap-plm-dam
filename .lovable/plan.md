# Work Order malfunction payload mapping

## Goal
Send the six requested malfunction values to SAP from both Create Work Order and Change Work Order without changing other functionality or validations.

| Existing screen value | SAP request key |
|---|---|
| Breakdown indicator | MSAUS |
| Malfunction start date | STRMLFNDATE |
| Malfunction end date | ENDMLFNDATE |
| Malfunction start time | STRMLFNTIME |
| Malfunction end time | ENDMLFNTIME |
| Breakdown duration | DOWNTIME |

## Confirmed current behavior
- The malfunction section already exists and recognizes both older SAP aliases and the requested date/time/duration names.
- Fields without configured mappings are held as screen-only drafts. Create Save does not pass these header drafts to its payload builder.
- Change collects these drafts, but both its itemized and legacy builders normally write only keys already present in the configured template. The requested fields can therefore be omitted with older templates.
- Existing ZM02 requirements cover malfunction start date, start time and Breakdown. These requirements will stay unchanged.

## Implementation
1. Add one shared mapping for these six fields, recognizing existing aliases: AUSVN, AUSBS, AUZTV, AUZTB, AUSZT and BREAKDOWN.
2. Extract the values from the same state used by the displayed controls. Explicit edits and clears take precedence; untouched Change values retain their loaded SAP baseline. Never substitute template sample values for empty screen fields.
3. Pass these values explicitly into both Save builders. Add the six canonical keys inside the existing request header/root, including when an older template omits them. Preserve object, wrapped and legacy row-array request shapes and all unrelated fields.
4. Keep Breakdown as X when checked and an empty string when unchecked. Normalize dates using the existing SAP YYYYMMDD convention; preserve time seconds using HH:mm:ss. Preserve entered duration, including zero and explicit blanks, without calculating duration or changing units.
5. Keep current layout, validation, endpoint selection, authentication, operations/components/services handling and response handling unchanged. Extend only the existing header readback comparison where needed to recognize these six field aliases; do not broaden row verification.

## Technical scope
- `src/pages/CreateWorkOrder.tsx`: connect displayed malfunction state to Create and Change Save.
- `src/lib/sapWorkOrderCreate.ts` and `src/lib/sapWorkOrderChange.ts`: accept the shared values and overlay only the six authorized new keys.
- A small shared malfunction mapping helper and focused tests alongside existing Work Order tests.
- No database migration, API Settings edits, deployment or live SAP writes are required for this code change.

## Verification
- Test each of the six fields in both builders, including templates that lack them.
- Test old aliases, explicit clears, unchecked Breakdown, zero duration, date/time normalization and untouched loaded Change values.
- Check existing request wrappers and legacy/itemized shapes remain intact and unrelated header/row fields remain unchanged.
- Run relevant existing Create, Change and Breakdown validation tests and check the latest application build result.
- Exercise both screens in the browser with intercepted SAP requests to verify the outgoing payloads without creating or changing real SAP orders.

## Acceptance
Both screens send the six specified keys with the values shown to the user. Existing new-order behavior, ZM02 validation, other field mappings and SAP request contracts remain unchanged apart from this explicit six-key extension. Actual SAP persistence will require a controlled DEV/QAS check after deployment.
