# Fix Notification Cause and Task F4 lookup race

## Goal
Ensure Cause and Task F4 values load only for the complete, current Notification Type and prevent an older SAP response from replacing newer results.

## Changes
- Debounce the automatic Cause and Task lookups while the Notification Type is being entered.
- Track the latest lookup for each section and ignore stale success or error responses from earlier values such as `M` after the field becomes `M1`.
- Keep Retry tied to the current Notification Type.
- Clear outdated options and errors when the Notification Type changes, without changing Create/Change payloads or other Notification behavior.
- Retain the configured Notification POST API, dynamic SAP target fields, and actual returned group/code/text values.

## Validation
- Simulate typing `M` followed quickly by `M1` and verify a late `M` error cannot appear.
- Verify Cause and Task independently populate from the `M1` response.
- Run the focused F4 tests, full test suite, type check, and browser verification.

## Technical detail
The current field-change effect starts parallel requests for every intermediate value. The fix will add per-section request identity checks plus a short input debounce, so only the newest response may update visible state.
