# Notification Maintenance Plant (SWERK) F4

## Goal
Replace the Notification screen’s Maintenance Plant text field with a live selector populated from the configured SAP F4 API, while preserving all current Notification behavior.

## Implementation
- Reuse the existing shared F4 integration and request the `swerk` values from the active API Settings configuration.
- Add independent loading, error, and retry handling for Maintenance Plant so it does not interfere with Planning Plant or other fields.
- Display each SAP option as `value - text`, including the supplied `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited` values when returned by SAP.
- Preserve QR, URL-prefilled, and loaded edit values by retaining the current value when it is absent from the latest F4 response.
- Keep the existing `maintPlant` state and unchanged `SWERK` Create/Change payload mapping; only the field’s input presentation and option loading will change.

## Validation
- Extend focused F4 coverage only if needed; SWERK parsing, SAP order, and case-insensitive keys are already covered by the shared tests.
- Verify the Notification create screen with a mocked SAP F4 response, including selection, existing-value preservation, error/retry behavior, and the unchanged save payload.
- Confirm the project builds cleanly and no new runtime or console errors appear.

## Scope
Only the Notification Maintenance Plant selector will change. Other Notification fields, SAP contracts, API Settings, and unrelated screens remain untouched.
