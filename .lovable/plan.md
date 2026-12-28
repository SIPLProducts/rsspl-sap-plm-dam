# Show SAP Forecast End zero date exactly

## Goal
When SAP returns `FORECAST_END_DATE` as `0000-00-00`, show that exact value in Order Confirmation Actual Data instead of a blank date box. Real dates and all other Order Confirmation behavior must remain unchanged.

## Current state
- `FORECAST_END_DATE` is already mapped in `MASS_FETCH_FORM_ALIASES` and is already defined as the Forecast End date slot in `orderConfirmationDetailLayout.ts`.
- `mapMassFetchRowToForm` currently skips every `0000-00-00` value, and `parseConfirmationDetail` converts the same placeholder to an empty string through `ds()`.
- `lineDateToInput` also converts the zero date to blank because a browser date input cannot display it.
- The editable Actual Data dialog uses a date input for Forecast End; the read-only Actual Data view displays the parsed `forecastEndDate` and `forecastEndTime` values.

## Changes
1. Preserve `0000-00-00` only for Forecast End when mapping Mass Fetch rows and parsing Confirmation Detail responses. Keep the existing blanking behavior for all other SAP zero-date fields.
2. In the editable Actual Data dialog, render Forecast End as a text input only when its value is `0000-00-00`, so the browser does not hide the SAP value. Allow the existing date handler to replace it with a manually entered real date; valid dates continue to use the existing date picker.
3. Keep the Forecast End time synchronized with SAP. When the zero date is preserved, a returned `00:00:00` remains visible instead of being suppressed because the date was blanked.
4. Leave the read-only Actual Data view using the same parsed values, so it also shows `0000-00-00` and the returned Forecast End time.
5. Do not change Save/Cancel request builders, SAP key names, payload formats, validations, other date fields, table columns, or any other screen.

## Verification
- Update focused Confirmation Detail tests to expect `forecastEndDate: '0000-00-00'` and `forecastEndTime: '00:00:00'` for the existing sample response.
- Add focused checks that a real Forecast End date still uses the existing date conversion and that another field's `0000-00-00` remains blank.
- Add a dialog check proving the zero date is visible as text and can be replaced without changing its SAP field key.
- Check editable and read-only Actual Data with a stubbed SAP response at desktop and narrow widths, including the Forecast End time.
- Run the focused Order Confirmation tests and review the build result. No database migration, backend function change, or deployment is part of this plan.
