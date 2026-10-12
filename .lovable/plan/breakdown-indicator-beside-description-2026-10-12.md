# Breakdown Indicator beside Description

## Change
- Add **Breakdown Indicator (MSAUS)** beside **Description (QMTXT)** in the Notification tab for Create and Edit, as confirmed.
- Use the existing checkbox, with compact SAP-style alignment. Keep the fields side by side when space permits and stack them cleanly on smaller screens.
- Retain the existing Breakdown Indicator in Malfunction data, sharing the same value so its current functionality is not removed. Give each visible control a unique label/input association.
- Keep Long Text, other fields, tabs, toolbar controls, and surrounding layout unchanged.

## Technical details
- The existing form already reads `MSAUS` from the API and includes its checked/unchecked value in Create and Change requests. Reuse that state and those handlers rather than introducing a second value or a new API call.
- Make the placement change in the Notification workspace and adapt the existing field rendering only as needed for unique control IDs.
- Preserve configured request templates, SAP checkbox encoding, validation, background record refresh, edit protection, CSRF handling, and success checks. Do not introduce fixed record values or change endpoints.

## Verification
- Test Notification-tab placement beside QMTXT and synchronized checkbox values across both tabs.
- Verify API-loaded checked and unchecked states, then toggle, Create/Save, and read back using controlled API responses; confirm MSAUS changes without altering unrelated payload fields.
- Check narrow and wide layouts, existing Notification regressions, and preview errors. Do not perform live SAP writes as part of testing.