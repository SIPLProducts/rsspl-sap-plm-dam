# Make Work Centre Fields Fully Dynamic

## Scope
- Audit the **Create/Edit Work Centre** screen and remove runtime field values supplied by fixed examples or code defaults.
- Keep Create fields empty until the user types a value or selects a value returned by the configured SAP lookup API.
- Keep Edit fields populated only from the live Work Centre GET response; absent SAP values remain empty rather than receiving fallback business values.
- Preserve manual entry for **Work Center (ARBPL)** and retain the current API-backed Plant and Cost Center selectors.
- Leave field labels, required validation, layout, Save/Cancel behavior, and every unrelated screen/API unchanged.

## Dynamic request handling
- Build Create and Change requests from the active API Settings configuration rather than relying on fixed Work Centre payload key lists or sample business values.
- Overlay current user-visible field values onto the configured request shape case-insensitively, preserving configured key casing, wrappers such as `CHANGE`, array structure, and SAP-only metadata that has no visible field.
- Never copy sample payload values into visible fields. User-entered values and live GET values remain authoritative for visible fields.
- Continue using the active SAP system and middleware settings for all requests and retain the current response/error handling.

## Validation
- Verify a new Work Centre opens without fixed business values and accepts manual ARBPL input.
- Verify Plant and Cost Center values still come from their live lookup APIs.
- Verify Edit loads all available values from the live GET response without fixed fallbacks.
- Verify Create and Change preserve the active configured request shape while replacing visible fields with the actual user/API values.
- Add focused regression tests for template preservation, case-insensitive overlays, nested capacity rows, configured casing, blank visible values, and `CHANGE` wrapping.
- Run Work Centre tests, type checks, preview build, and browser checks for Create and Edit.

## Technical note
The current form already initializes Create values as empty and hydrates Edit from SAP. The main change is to remove the fixed payload contracts in the Work Centre Create/Change helpers and reconcile values dynamically with the active API configuration, without altering sample data shown inside API Settings or other modules.
