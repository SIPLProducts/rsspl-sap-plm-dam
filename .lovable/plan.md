# Order Confirmation Display — API Description

## Scope
Populate the **Description** column immediately before **Record Type** in Order Confirmation Display from each confirmation row’s API `description` value, as shown in the supplied screenshots. Do not change Work Order Components.

## Confirmed current state
- The FETCH_DISPLAY parser already assigns a confirmation row’s `description` to its display line.
- The table already renders that line description before Record Type.
- The existing FETCH_DISPLAY test fixtures do not include descriptions on confirmation rows.

The reason for the blank column is not yet confirmed; do not replace the mapping or invent values without reproducing the problem.

## Work
1. Exercise the normal Order lookup with the supplied response structure, including separate operation and confirmation descriptions. Compare the response, parsed lines and displayed cells to locate where the text is missing. Check the selected Display connection if the screen receives a different response; preserve connection selection rules.
2. Make only the response-reading or display correction supported by that check. Bind confirmation descriptions to their own `description` key, not to operation text or Record Type Description. If no correction is needed for the supplied structure, report that clearly and identify the remaining evidence needed for the blank live result.
3. Keep absent descriptions blank. Preserve existing operation descriptions, row grouping, record selection, Actual Data navigation, column positions and all other values.

## Technical safeguards
Keep the API address, method, FETCH_DISPLAY payload, CANCEL value, CSRF handling and legacy Mass Fetch fallback unchanged. Do not add hardcoded descriptions or modify write payloads, Cancel Confirmation, or other screens.

## Verification
- Add focused tests with two distinct confirmation descriptions (including `Work pending yet to confirm` and `still 9 hour work` from the screenshot), a separate operation description, and a missing description.
- Run the relevant Order Confirmation tests.
- Verify the normal signed-in lookup shows each description beside its own Record Type, and selecting a row still enables Actual Data.
- Check desktop and narrow-screen scrolling and confirm the outgoing request is unchanged. Distinguish controlled-response checks from any live SAP result that cannot be verified.
