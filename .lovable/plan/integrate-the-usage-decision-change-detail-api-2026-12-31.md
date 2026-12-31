# Integrate the Usage Decision Change DETAIL API

## Scope
Connect Usage Decision Change to the supplied POST `/dam_cal/usage_change/udc?sap-client=300` API. Keep the Inspection Lot-only entry, existing layout, sidebar, routes, permissions, Result Recording View and UD Submit behavior unchanged. Do not change Create or Display.

## Request and connection
- Replace the Change screen's current Display DETAIL read plus Create DETAIL read with one Change DETAIL read.
- Send exactly `{ "DETAIL": { "INSPLOT": "<entered inspection lot>" } }`, with the entered identifier trimmed but not converted to a number or replaced by the sample `140000000039`.
- Resolve the API by POST method and `/dam_cal/usage_change/udc` address, not its display name, so the screenshot's “Fetch User Decision API In Change” configuration can be used.
- Hydrate API, SAP System and Middleware settings before choosing the active environment's API. Reject inactive-only or ambiguous matching connections instead of falling back to another environment or to Create/Display APIs.
- Use the existing SAP proxy and global connection inheritance. Do not embed `http://10.150.1.21:8103` or credentials in the page, alter the active system, or call SAP directly from the browser. The selected SAP System must have the intended host configured.
- Add a missing-only Change API default to the existing API Settings initialization, using a blank Inspection Lot DETAIL template. Reuse existing configurations without renaming, overwriting or duplicating them.

## Response mapping
Map the supplied response directly:

| Existing screen value | SAP field |
|---|---|
| Inspection Lot | INSPLOT |
| Order No | AUFNR |
| Equipment No | EQUNR |
| Equipment Description | EQKTX |
| Plant | WERKS |
| Status table column | STATUS |
| Saved UD Code | UD_MADE_CODE |
| Saved valuation label | UD_MADE_VALUATION_LABEL |
| Read-only Completion Date | UD_MADE_DATE |
| UD dropdown value | UD_CODES[].CODE |
| UD dropdown description | UD_CODES[].DESCRIPTION |
| Choice raw valuation | UD_CODES[].VALUATION_CODE |
| Choice valuation label | UD_CODES[].VALUATION_LABEL |

- Preserve identifiers, raw UD/valuation codes and dates as returned. Keep saved Completion Date in DD-MM-YYYY display; do not replace it with the response's separate COMPLETION_DATE.
- Retain UD_MADE_CODE_TEXT, UD_MADE_VALUATION, COMPLETION_DATE, UD_DONE, END_DATE, UD_CODE_GROUP, QUALITY_SCORE, FOLLOWUP_ACTION and FOLLOWUP_ACTION_TEXT in the isolated mapped detail without adding new editable fields or extending writes.
- Populate the inspection-lot table only from the matching loaded detail, including the returned STATUS instead of the current blank status.
- Populate code choices from SAP, including A, R1 and R2 when returned; do not hardcode these sample options. Preserve a saved code absent from the choice list using the current fallback-option behavior.
- Keep Valuation read-only and preserve the existing saved-value presentation rather than introducing new field behavior.

## Validation, loading and errors
- Require a nonblank Inspection Lot before any SAP call; preserve leading zeros and reject missing or mismatched returned INSPLOT.
- Parse object or JSON replies and bounded known wrappers. Reject malformed JSON, invalid detail/code structures, HTTP failures and explicit SAP business failures; use actual INFO/MESSAGE/MSGTXT where available.
- Treat legitimate SAP no-data replies as no loaded decision, never as an empty editable record. Treat STATUS such as “UD ICCO” as status text, not a failure flag.
- Show loading on Get Details and Usage Decision Details; keep editing/submission unavailable until a matching detail loads.
- Clear loaded values and expansions when the entered lot changes. Keep late replies and environment changes from restoring stale details.
- Preserve synchronous duplicate-write protection and persistent SAP error messages.

## Existing writes stay unchanged
Only a DETAIL request and response were supplied. Do not infer SAVE or SUBMIT support at the new address. UD Submit continues through the existing SAVE-then-SUBMIT helper and existing write endpoint, using the selected UD_CODE and saved date with the same payload fields and success checks. Result Recording View keeps its existing read-only GET and local Split behavior.

## Technical changes
- Add an isolated `src/lib/sapCalibrationUsageDecisionChange.ts` module for configuration matching, exact DETAIL payload, response mapping and the configured proxy read.
- Update only the Change page's detail query, returned choices and table status mapping.
- Add the new config to missing-only API Settings initialization without modifying other endpoint contracts.
- Add focused module and screen tests using the supplied JSON as a test fixture, not runtime data.
- No database migration, backend/edge-function change or QAS deployment.

## Verification
- Test the supplied response's complete mapping, especially R1/R2 choice valuation fields, saved date versus COMPLETION_DATE and STATUS.
- Test one exact POST DETAIL request, active-environment/config-name-independent selection, inactive/duplicate rejection, blank input, malformed replies, no-data, SAP failure and mismatched identities.
- Update Change-screen tests to require one new DETAIL read and prohibit calls to the old Create/Display DETAIL APIs.
- Retain tests for read-only details, dynamic UD choices, input reset/late replies, Result Recording View, and unchanged SAVE/SUBMIT requests and failure sequencing.
- Run related Calibration and configuration tests, confirm compilation, and check the screen with simulated supplied SAP responses across desktop and phone.
- Do not claim live SAP connectivity from simulated checks; no live SAP write or deployment is included.
