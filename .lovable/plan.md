# Faster Notification Display → Edit loading

## Confirmed cause
- Display passes the selected live record to Edit, but Edit’s loading effect does not use it, despite its prefill comment.
- Edit waits for a settings fetch, then its GET helper fetches API settings again alongside SAP system and middleware settings.
- The form is populated only after a full Notifications GET completes and the selected record is found. SAP/tunnel latency itself is not yet measured.

## Scoped fix
1. Populate Edit immediately from the selected record’s complete SAP response, validating its notification ID against the requested record with leading-zero equivalence. Accept only matching live SAP data, not demo records or guessed values.
2. Reuse a single normalization path for the passed response and fresh GET response. Preserve nested/flat responses, dates/times, breakdown values, all item rows, Causes, Tasks, Activities and additional configured fields.
3. Remove the redundant settings fetch from the Edit loading sequence. Resolve current GET and Change settings through existing inheritance before refreshing; do not change settings behavior for other callers.
4. Refresh SAP data in the background while keeping selected data visible. Prevent delayed responses from replacing user changes in any tab or a newly selected record. Reset record-specific state on navigation, and ensure hidden live values and edit baselines remain consistent.
5. Retain the existing Save loading guard until fresh data and configuration are ready. Handle errors with guaranteed loading cleanup, preserve visible selected data on read failure, and block saving an unverified or missing record rather than bypassing SAP checks.
6. Preserve direct-open and page-reload behavior: without matching passed data, load through the existing configured GET and show clear loading/error states.

## Functionality boundaries
- No changes to Create, Change payload templates, CSRF, SAP timeouts, middleware, selected-record/task actions, F4 contracts, QR, roles, API Settings or unrelated screens.
- No invented detail endpoint, hardcoded record IDs, synthetic records, write replay or acceptance of HTTP 200 as business success.

## Technical details
- Keep changes focused on Notification Edit hydration and a small reusable normalizer/loader helper if required.
- Use selection/request guards plus a synchronous edit-change guard covering headers, dynamic fields and all collections; keep preview hydration separate from write readiness.
- Document the loading rule in the architecture guide and track implementation/verification in the roadmap.

## Verification
- First reproduce Display → Edit with a deliberately slow controlled SAP GET and measure time to visible selected values and request counts before/after.
- Browser-check matching selected data before GET completion, fresh readback, edits made during refresh in every relevant tab, rapid record switching, direct links, absent/mismatched passed data, read failure and loading cleanup.
- Test flat/nested responses, multiple item rows, empty collections, hidden field preservation and unchanged configured Change payload generation.
- Run Notification regression tests and inspect preview build/runtime diagnostics. Verify Save protection without issuing real SAP writes.
- Report controlled results separately from live SAP checks; live write verification requires a reachable SAP system and an approved test record.