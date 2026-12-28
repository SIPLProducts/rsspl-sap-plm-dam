# Fix Forecast End mapping in DEV preview

## Goal
Display SAP’s Forecast End date and time in Order Confirmation Actual Data, including `0000-00-00` and `24:00:00`, without changing requests, Save behavior, validations or other date fields.

## Confirmed findings
- The supplied screenshot is the read-only Actual Data layout.
- The response screenshot uses `FORECAST_END_DATE` and `FORECAST_END_TIME`.
- The read-only detail parser looks for `forecastEndDate` and `forecastEndTime`. Its lookup ignores letter case but not underscores, so it cannot match those uppercase underscore-separated keys.
- The earlier read-only browser fixture supplied camel-case keys; its passing result did not cover the response keys in this screenshot.
- The editable Mass Fetch path already flattens `CONFIRMATION_INPUT` and recognizes the uppercase Forecast End keys.

## Changes
1. Reproduce the failure through the read-only Actual Data screen with the screenshot’s exact Forecast End keys. Confirm the containing response structure before extending any container mappings.
2. Add isolated response aliases for Forecast End date and time in the detail parser. Preserve current camel-case support and deterministic precedence if both forms exist. Accept only the known equivalent container names if reproduction confirms they are needed.
3. Keep SAP’s zero date visible and retain `24:00:00` without converting it to a blank or a different time. Retain existing real-date presentation.
4. Do not alter API selection, configuration, request bodies, write builders, other date/time formatting or the editable screen’s controls.

## Verification
- Add regression tests with uppercase Forecast End keys, camel-case keys, zero date with `24:00:00`, and a real date.
- Verify the selected operation receives its own values when multiple operations are returned.
- Retain checks that unrelated zero-date fields keep their existing behavior.
- Exercise the full read-only screen at desktop and the reported preview width using the uppercase response, not only a directly mounted parser fixture.
- Recheck the editable Actual Data screen for regressions and run the relevant existing tests and build checks.

## Technical scope
Primary change: response-only Forecast End lookup in `src/lib/sapOrderConfirmation.ts`, with focused tests beside the existing Order Confirmation detail tests. No database migration or backend-function change is planned. If the exact screen reproduction exposes a different cause, confirm it before changing additional code.
