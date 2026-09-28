# Integrate Order Confirmation Create API

## Goal
Connect the existing **Confirm** action to the configured live SAP endpoint `/dam/iw41/confirmation?sap-client=300`, send the supplied request structure, and use SAP's returned `MSGTXT`, `NUMBER`, and `STATUS` dynamically without changing unrelated behavior or the current screen layout.

## Current state confirmed
- The Order Confirmation screen already submits through the shared SAP proxy and global SAP/API settings.
- The active **Create Order Confirmation** POST configuration already contains the supplied endpoint, request template, and response preview.
- The screen's current request normalizer still uses an older payload shape and does not include `PLANT`, `WORK_CNTR`, `PERS_NO`, `POSTG_DATE`, `ACT_WORK`, or `UN_WORK`.
- The saved API field mappings are currently unrelated Work Order fields, despite the correct confirmation body template being present.

## Implementation
1. **Make the configured confirmation template authoritative**
   - Build the Create request from the active API's saved JSON body template rather than hardcoded sample values.
   - Preserve the exact supplied keys and their configured types, including numeric `ACT_WORK`.
   - Overlay the existing screen values onto their SAP fields:
     - Order Number → `AUFNRD`
     - Confirmation Number → `RUECK`
     - Operation → `VORNR`
     - Actual Start/End Date → `ISDD` / `IEDD`
     - Actual Work Hours → `ACT_WORK`
     - Work Unit → `UN_WORK`
     - Duration Unit → `OFMNU`
     - Final Confirmation → `AUERU`
     - Confirmation Text → `LTXA1`
   - Retain configured values for fields not exposed by the current UI, such as `PLANT`, `WORK_CNTR`, `PERS_NO`, `POSTG_DATE`, `LEKNW`, and the remaining optional fields.

2. **Align API Settings with the Create contract**
   - Define/reconcile the Order Confirmation field mappings from the saved request template so the API Settings editor shows the actual confirmation keys instead of unrelated Work Order fields.
   - Keep the endpoint, POST method, Basic Auth, global SAP system inheritance, proxy secret, timeout, and existing CSRF/proxy behavior unchanged.

3. **Handle the SAP response dynamically**
   - Parse both direct and proxy-wrapped array/object responses.
   - Treat SAP `STATUS` and `NUMBER` as the business result rather than relying on a hardcoded success string.
   - Show SAP's returned `MSGTXT` in the existing notification flow; include returned status/number details when available.
   - Preserve the existing success navigation to Work Orders and existing error behavior.

4. **Protect existing behavior**
   - Keep Fetch Details, form controls, final-confirmation toggle behavior, saved working values, cancel action, role access, and all unrelated screens unchanged.
   - Ensure dates entered through the existing date controls are serialized in SAP's `YYYYMMDD` format while already formatted values remain valid.

5. **Verification**
   - Add focused tests for exact payload keys, configured-template merging, numeric `ACT_WORK`, date formatting, and dynamic success/failure parsing.
   - Exercise the Order Confirmation screen with a mocked SAP response matching the supplied array structure and verify the outgoing POST body, returned message, and success navigation.
   - Confirm the preview builds cleanly and no runtime errors are introduced.
