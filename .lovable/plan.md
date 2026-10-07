# Remove static Notification field values

## Changes
- Start every visible Notification Create field empty unless it is populated by user input, QR input, or a live API response.
- Stop displaying values copied from the configured Create/Change body template. Keep that complete template internally so its SAP-only values and request shape are still preserved when saving.
- Initialize Items, Causes, Tasks, and Activities with no visible rows. **Add** creates a blank row without generated sort numbers or sample values.
- Replace the fixed Priority value list with a manual field so only a user-entered or live SAP value is shown; no priority codes or descriptions will be embedded in the screen.
- Remove current-date, current-time, midnight, `0001`, and similar display fallbacks. In Change mode, a missing API field remains blank rather than receiving a local fallback.
- Keep API-derived F4 choices for Planning Plant, Maintenance Plant, Cause, and Task. Keep the selected live value visible, including values not present in a later lookup response.
- Keep Functional Location/Equipment fetch, QR input, dynamic API fields, Create, Change, validation, and navigation behavior unchanged.

## Request preservation
- Build Create and Change requests from the active API body template exactly as today.
- Overlay only actual user-entered or API-received values onto that template.
- Preserve configured hidden/SAP-only fields, configured casing, nested row metadata, and all unrelated API keys without showing them as field values.

## Verification
- Confirm a new Notification opens with no prefilled field or line-item values.
- Confirm live technical-object and F4 responses populate the relevant fields and selectors.
- Confirm an existing Notification shows only values returned by its live GET response, with absent dates/times left blank.
- Capture Create and Change requests to verify configured hidden values and payload contracts remain intact.
- Run focused Notification tests, the full test suite, type checking, and the preview build check.

## Technical details
- Separate the visible form state from the configured payload-template state in `CreateNotification`.
- Remove visible initialization through configured array rows and configured dynamic scalar values while retaining them in payload composition.
- Remove generated item numbering and edit-mode date/time fallbacks.
- Do not change Notification Display, middleware, SAP API settings, or any other screen.
