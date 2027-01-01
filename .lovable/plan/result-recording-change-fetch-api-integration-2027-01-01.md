# Result Recording Change: fetch API integration

## Scope
Integrate only the supplied inspection lot fetch API into Result Recording Change. Preserve its single Inspection Lot entry, existing design, Filter Order, View, and Split/Close behavior. Other screens and their SAP contracts remain unchanged.

The current Change page calls the Display helper and labels measured-value edits as temporary. Replace only its read connection with a dedicated Change read. Save, Submit, and characteristic lock/unlock requests are excluded until the remaining API contracts are supplied.

## Implementation order

1. **Add an isolated Change fetch connection**
   - Send POST to `/dam_cal/results_change/rrc?sap-client=300` with exactly `{"GET":{"INSPLOT":"<entered inspection lot>"}}`.
   - Use the configured active SAP system and existing middleware, credentials, and transport rules. Do not hardcode the supplied private host into the screen or change global settings.
   - Identify the saved API by POST method, endpoint path, selected environment, and GET action where action-specific configurations exist. Reject ambiguous or inactive configurations rather than selecting an unrelated API.
   - Hydrate settings before choosing the connection; reject blank lots and preserve leading zeros.

2. **Populate the supplied response dynamically**
   - Require the returned INSPLOT to match the requested lot.
   - Map WERKS, EQUNR, EQKTX, AUFNR, AUFTEXT, LOT_CREATED, STATUS, and ACTIVITY to their corresponding read-only details. Format Lot Created Date as DD-MM-YYYY.
   - Retain INSPOPER internally without adding an editable operation field. Show submitted state from SUBMITTED.
   - Populate characteristic details from CHAR: number, text, specifications, inspect/inspected counts, acceptance/rejection, valuation, status, lock state, result, and defect class.
   - Populate Split values from UNITS and correlate RESVAL by numeric characteristic/result identities with leading-zero normalization. Preserve original values, measured values, result IDs, precision, valuation codes, unit direction, and descriptions; reject conflicting or duplicate identities rather than pairing values by array position.
   - Use Change-only types and mapping so Display and Create parsers and payload builders do not change.

3. **Respect SAP editing restrictions without adding writes**
   - Only Measured Value remains potentially editable, as previously requested; all other information stays read-only.
   - Allow temporary edits only when EDITABLE is X and the characteristic is not locked. A locked characteristic cannot be edited until the later unlock integration is available.
   - When EDITABLE is blank, display “Usage decision is already made for this lot” and make values read-only.
   - Keep a clear notice that any permitted edits are not saved to SAP yet. Do not add Save, Submit, or nonfunctional unlock buttons.

4. **Show fetch outcomes with Swal**
   - Accept the documented successful response without requiring STATUS_CODE=200 when the matching lot and valid details are present.
   - Treat STATUS_CODE=101 as an unsuccessful fetch and show the supplied INFO text, without rendering a successful lot or retaining old results.
   - Show SAP error text as plain text in Swal, including structured HTTP failures when available. Use a concise fallback only when SAP supplies no message.
   - Show one success message for a completed user-requested fetch, using SAP text when available and “Inspection lot details loaded.” otherwise. Never imply a save occurred.
   - Prevent duplicate popups and suppress outcomes from stale lot/environment requests.

5. **Verify the isolated integration**
   - Add focused tests for the exact endpoint/body, configuration selection, no-status-code success, INFO errors, AUFTEXT mapping, UNITS/RESVAL identity matching, lock/editability rules, leading zeros, and preservation of loaded values.
   - Test lot changes, repeated Get Details, and environment changes so old results and drafts cannot overwrite newer ones.
   - Test that no Save, Submit, lock, or unlock request occurs and that each fetch produces at most one Swal outcome.
   - Check desktop and phone layouts in the existing light and Glass themes using mocked SAP responses; run the relevant tests and verify the latest build result.

## Technical boundaries
Use a dedicated `sapCalibrationRecordingChange` helper and the existing Change page/table. Keep requests through the existing SAP transport, and keep server reads in the existing query flow. Do not modify database schema, global connection settings, or other calibration screens. Do not issue real SAP writes as part of verification.

## Deferred
Save, Submit, and lock/unlock integration await the remaining supplied guide pages. Live connectivity to the private SAP host and QAS deployment are not established by mocked checks.
