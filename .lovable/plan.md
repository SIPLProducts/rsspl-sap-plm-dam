# Dynamic Order Confirmation Fields

## Goal
Display every field defined by the active **Create Order Confirmation** API configuration on the Order Confirmation screen, while preserving the existing page layout, Fetch Details flow, Confirm action, and unrelated features.

## Current state verified
- The active Create API configuration defines 21 fields and a matching 21-key request body template.
- The screen currently renders a fixed subset of those configured fields.
- The Create response is an array containing dynamic `MSGTXT`, `NUMBER`, and `STATUS` values; the existing success/error handling already reads those values dynamically.

## Changes
1. **Build the form from the active API configuration**
   - Load the active Create Order Confirmation field definitions and body template.
   - Render fields in the configured order using their configured label, SAP parameter, data type, and required flag.
   - Include all configured fields rather than maintaining a separate hardcoded visible-field list.

2. **Preserve appropriate controls and behavior**
   - Use date, time, decimal, text, and switch controls according to each configured field's type and known indicator behavior.
   - Keep Final Confirmation as the existing switch and retain its current interaction with Actual Work and Remaining Work.
   - Preserve values loaded by Fetch Details and values already stored in the working payload.
   - Keep the existing three-column responsive layout and current styling.

3. **Submit the complete configured payload**
   - Ensure edits to every displayed field flow into the existing payload builder.
   - Keep exact SAP parameter casing and configured template values.
   - Continue normalizing dates and decimal values before the POST request.
   - Keep dynamic handling of `MSGTXT`, `NUMBER`, and `STATUS` unchanged.

4. **Verification**
   - Add focused tests proving all configured fields render and submit without missing or renamed keys.
   - Verify required markers and input types follow the API configuration.
   - Run the full test suite and complete the browser flow with a mocked SAP response, confirming successful navigation and response messaging.

## Technical details
- The API Settings field definitions remain the source of truth for visibility, order, labels, types, and required status.
- No SAP values will be hardcoded into the page; defaults continue to come from the configured request body template.
- No database schema or unrelated page changes are needed.
