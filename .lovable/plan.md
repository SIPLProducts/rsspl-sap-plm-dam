# Resolve the recurring Notification Display failure

## Confirmed evidence
- The supplied production screenshot shows API Settings returning live Notification data in **28,515 ms**. The Display screenshot shows the app’s read-timeout message, which the current request helper generates when its browser deadline aborts the request.
- The current code already shares the Notification GET transport between Display and API Settings. Removing CSRF headers again or replacing the table is not an evidence-backed fix.
- The connected project currently has one active Get Notifications GET configuration, a blank body template, and a **30,000 ms** endpoint timeout. Its proxy URL override matches the global middleware URL; the global timeout is also 30,000 ms. These reads do not establish the configuration of a separate self-hosted production backend.
- GET requests currently pass the configured timeout to middleware and impose a browser deadline of that timeout plus a fixed five-second allowance, including response download/parsing.
- A fresh preview check sent one bodyless GET without CSRF Fetch. Middleware replied after approximately 21.7 seconds, and the screen showed **“Could not reach SAP”**, not the production browser-timeout failure.

**The precise production trigger is still unconfirmed.** The evidence points to a request deadline/connectivity issue rather than missing table columns, but does not yet prove whether production uses different saved settings, an unsaved API Settings test, response-transfer delay, or slower SAP execution.

## Implementation
### 1. Establish the exact failing boundary
- Compare Display and API Settings using the same saved Notification configuration and active SAP system, with read-only requests only.
- Record sanitized evidence: selected configuration identity, saved versus edited settings, method, endpoint, body presence, configured timeout, request start, response-header arrival, response completion, and abort source.
- Compare the production failure with its matching middleware request/response evidence. Distinguish browser cancellation from tunnel failure, middleware timeout, and SAP error.
- Inspect whether the production frontend contains the current shared request path. Do not publish automatically.
- If production evidence cannot be obtained from this environment, provide a credential-free diagnostic result the user can share; label the remaining diagnosis unverified instead of claiming a permanent fix.

### 2. Correct the confirmed cause at its source
- Keep Display and the saved API Settings test tied to the same resolved configuration and Notification GET request definition. Identify unsaved test changes rather than silently applying them to Display or saving them.
- If the browser deadline is the cause, make transport allowance explicitly configurable and bounded for Notification reads, covering response transfer as well as SAP waiting. Keep the configured SAP timeout authoritative; do not blindly increase every timeout or remove cancellation.
- If SAP itself exceeds its configured budget, report the measured duration and correct the specific Notification timeout only with evidence and an explicitly saved setting. If SAP processing or tunnel availability is the cause, name the required external correction rather than masking it with frontend retries.
- Guard Notification list refreshes against overlapping/stale requests so an older failure cannot replace a newer successful result. Preserve existing return values used by action readback handlers.
- Separate browser-deadline, middleware/SAP-timeout, connectivity, and invalid-response errors while retaining safe retry and existing uncertain-write warnings.

### 3. Preserve existing functionality
- Retain full live response rows, dynamic columns, array View dialogs, filters, charts, pagination, selection, and edit navigation.
- Preserve all eight form tabs, F4 lookups, Create/Change payload templates, CSRF write handshakes, and selected-record/task action contracts.
- No hardcoded SAP hosts, credentials, notification IDs, sample rows, statuses, or success messages. No invented GET bodies or unsupported SAP pagination parameters.
- No database migrations, backend resets, automatic configuration rewrites, automatic write retries, or unrelated module changes.

## Verification
- Add regression tests for identical saved Settings/Display requests, endpoint/global timeout inheritance, edited-versus-saved configuration, delayed headers, delayed response bodies, browser versus middleware failures, overlapping refreshes, and stale-result protection.
- Reproduce both screenshot outcomes with controlled responses, including a slow successful read and a request crossing the configured deadline. Controlled tests must not be reported as live SAP verification.
- Browser-check table loading, Retry, filtering, array dialogs, and action readback behavior; run relevant Notification/shared-request regressions and inspect preview build errors.
- Verify live production Display readback against the same saved configuration before declaring the root cause resolved. No live SAP writes are required or authorized by this task.

## Technical scope
Limit edits to Notification read/configuration handling, targeted timing/error diagnostics, list request lifecycle, and regression tests. Change shared transport behavior only through an isolated Notification option where necessary, leaving other callers and SAP write contracts unchanged. Record the confirmed cause and distinguish code corrections from production connectivity or SAP-side blockers.