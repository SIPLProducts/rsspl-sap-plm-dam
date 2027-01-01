# Integrate Usage Decision Change SUBMIT

## Scope
Update only Usage Decision Change to use the supplied POST `/dam_cal/usage_change/udc?sap-client=300` SUBMIT contract and display the actual SAP success/error message in SweetAlert. Keep Usage Decision Create, Display, Results Recording, navigation and permissions unchanged.

## Confirmed current behavior
- Change already loads the entered Inspection Lot with `DETAIL.INSPLOT` from this endpoint and provides live SAP UD Code choices.
- Its UD Submit currently calls the shared Create helper, which sends SAVE and then SUBMIT to `/dam_cal/usage_decision/decision`. This differs from the newly supplied Change contract.
- Success and write errors already use SweetAlert, but the new response's `MSG` and returned decision metadata are not handled by a Change-specific submit helper.
- The current configuration selector matches the endpoint only; separate DETAIL and SUBMIT settings at that address would currently be treated as duplicates.

## Implementation
1. Extend the isolated Usage Decision Change helper with an action-aware configuration selector. Prefer active settings for the selected SAP environment and the requested DETAIL or SUBMIT body root, regardless of the API's name. Preserve saved settings; reject ambiguous or inactive candidates rather than selecting another environment. Where only the existing shared endpoint configuration exists, reuse its connection without merging its template samples into the outgoing payload.
2. Send one Change write using exactly:
   ```json
   {"SUBMIT":{"INSPLOT":"<loaded inspection lot>","UD_CODE":"<selected live UD code>"}}
   ```
   Use current SAP system/middleware settings and the existing CSRF transport. Do not hardcode the supplied host, lot, user, code, date, response message or valuation. Do not send a preceding SAVE, COMPLETION_DATE, or any additional keys.
3. Keep inspection-lot identity checks, required UD Code validation, live-option validation, loading indicators, environment guards and duplicate-click protection. Keep saved Completion Date read-only, but remove it as a prerequisite for this Change write because the supplied contract does not require or send it. Leave the Create screen's date validation and SAVE-then-SUBMIT flow untouched.
4. Parse the supplied response safely, including bounded supported envelopes and JSON strings. Require affirmative business success (`STATUS_CODE=200`), not HTTP success alone. Validate returned UD_CODE against the submitted code and any returned lot identity against the submitted lot. Use SAP `MSG`, falling back to `INFO` or existing message aliases, as plain SweetAlert text; never concatenate duplicate messages or render HTML.
5. Show one success or error SweetAlert per submission. Preserve SAP error text for business errors and HTTP failures when available. For malformed responses, transport failures or uncertain outcomes, show a clear error without automatically retrying the write.
6. After confirmed success, refresh the current Change details so code, saved date and valuation reflect SAP. Keep returned user/date/time/valuation values response-only. Distinguish a failed refresh from a failed write; do not resend SUBMIT or erase an unsaved selection on failure. Preserve the existing Result Recording View and Split behavior.

## Technical details
- Change-specific payload building, configuration selection, result parsing and transport belong in `src/lib/sapCalibrationUsageDecisionChange.ts`.
- Replace only the Change page's shared `submitUsageDecisionWithSave` call; retain the shared Create helper unchanged.
- Adjust focused tests beside the existing Change helper and screen tests. No schema migrations, new backend functions, or changes to other screens are required.

## Verification
- Test exact SUBMIT payload, one write/no SAVE, dynamic lot/code, blank/invalid selection rejection and leading-zero preservation.
- Test separate DETAIL/SUBMIT configurations, shared connection compatibility, inactive/duplicate settings and environment changes.
- Test the supplied success shape and exact SweetAlert message, business failure, HTTP failure with SAP message, malformed JSON, missing/contradictory status, mismatched code/lot and no automatic retries.
- Test busy state, duplicate clicks, successful detail refresh, refresh failure after confirmed write, and unchanged read-only date and Result Recording View.
- Run focused Change tests plus existing Create-flow regression tests; inspect current build checks and exercise mocked browser success/error flows. Do not perform live SAP writes or deploy to QAS as part of verification.
