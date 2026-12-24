# Dynamic user ID in Work Order Fetch

## Current state
Work Order Fetch normalizes its body to `{ order }`, discarding `ZUSER_ID` even when it is present in the API Settings template. Both the work-order detail screen reads and API Settings Send Request use the shared Fetch submission helper.

The lower-level GET sender is also used by Order Type → Maintenance Activity, so user-ID enforcement must stay in the Work Order Fetch helper rather than the generic GET sender.

## Changes
1. Resolve and trim the current SAP session user immediately before each Work Order Fetch request.
2. Send the existing top-level `order` plus a single uppercase `ZUSER_ID` containing that current user. Override stale or manually entered user IDs; never use a hardcoded value, connection username, or demo role.
3. Apply the same behavior to detail reads used by Change/Display and save verification, and to API Settings Send Request.
4. Preserve existing order aliases, trimming, lack of automatic order padding, and the existing flat request shape.
5. When no valid SAP user ID is available, stop the Fetch request and show a clear SAP sign-in message, consistent with Create and Change. Do not silently substitute another identity.

## Boundaries
Keep configured GET URLs, raw JSON GET bodies forwarded by the proxy, authentication, read-only token behavior, request tracking, deadlines, response interpretation, and existing error handling unchanged. Do not alter Order Type → Maintenance Activity, generic GET requests, Work Order list requests, Create/Change payloads, or saved API configurations. No QAS data changes.

## Verification
- Test current user mapping, whitespace trimming, stale template/user overrides, session changes between requests, and missing/blank/malformed sessions.
- Update existing Fetch transport tests to expect `ZUSER_ID` and provide a controlled SAP session; verify order handling and GET forwarding remain unchanged.
- Verify Order Type → Maintenance Activity continues using its existing payload without the new Fetch user requirement.
- Check controlled Work Order detail and API Settings requests in Chromium, including missing-user blocking, without live SAP calls.
- Run focused regressions and check the latest build results. Live SAP acceptance and QAS deployment remain separate user-side checks.
