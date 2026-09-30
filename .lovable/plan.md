# Functional Location Display Field Alignment

## Goal
Update only the main Functional Location Display table so its columns match the active Functional Location Create API payload. Keep the existing page layout, filters, charts, links, refresh behavior, APIs, and SAP-style Equipment table unchanged.

## Implementation
- Load the active Functional Location Create POST configuration alongside the existing Display GET configuration.
- Derive the allowed location columns and their order from the Create API's configured request body, including configured fields even when the current GET response has an empty or missing value.
- Match Create payload keys to live GET response keys case-insensitively and display the response values; never use sample or fixed cell values.
- Remove main-table columns that are returned by GET but are not present in the active Create payload.
- Use labels from the active Create API field mappings, with the existing readable-label fallback when a configured label is unavailable.
- Preserve the Functional Location link behavior for its matching payload field.
- Keep nested `EQUIPMENT` response rows in the existing separate SAP-style Equipment table; they will not be folded into or removed with the location columns.

## Validation
- Add regression coverage proving the main columns follow the Create payload order, include configured blank/missing response fields, ignore extra GET-only fields, and match response values without case sensitivity.
- Verify the Functional Location screen with representative live-shaped GET data and active Create configuration.
- Confirm search, filters, charts, location navigation, refresh/error states, and the SAP-style Equipment table still work.
- Run the complete automated test suite, type checks, and preview build check.

## Scope Protection
- No endpoint, request payload, middleware, backend, or API Settings changes.
- No changes to Functional Location Create/Change behavior or any other screen.
- No hardcoded field list, labels, or SAP values; the active Create API configuration remains the source of truth.
