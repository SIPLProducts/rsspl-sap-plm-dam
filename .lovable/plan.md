# Fix overlapping Notification progress indicators

## Confirmed cause
The Change Notification Save button uses the screen’s `saving` state, while the central indicator uses individual request activity. Save includes settings reads, a live-record precheck, a token fetch, the update and verification reads. The central indicator can therefore change between Loading and Saving, or disappear between requests, while the button continues showing Saving.

The Notification detail fetch also uses PUT for a read-only operation. The shared tracker currently labels any non-GET request as Saving, so opening a notification can show the wrong label too.

## Changes
1. Keep one continuous Save activity from the start of a validated Create/Change submission until its existing cleanup finishes. It must take precedence over its nested reads, including prechecks, token fetches and verification.
2. Use the central indicator as the only animated progress display during Notification Save. Keep the Save button disabled with its normal label and icon, retaining the existing duplicate-submission guards.
3. Give the Notification detail fetch explicit read activity for its complete token-and-PUT sequence. Initial Display/Change reads show Loading, not Saving, without changing the PUT method or its body.
4. Preserve independent request cleanup: overlapping reads cannot clear a Save operation, and success, rejection, early return and timeout cannot leave an indicator stuck.

## Boundaries
Keep SAP endpoints, methods, bodies, credentials, token handling, validations, response interpretation, navigation and result messages unchanged. Do not alter unrelated screens or suppress legitimate initial loading. Retain existing silent lookup behavior.

## Technical details
Reuse the shared activity registry in `src/lib/sapActivity.ts` with operation-level ownership and explicit activity intent. Apply Save ownership in `src/pages/CreateNotification.tsx` and read ownership in `src/lib/sapNotificationFetch.ts`, using the existing cleanup paths. Nested transport activity must not change the parent operation’s displayed intent.

## Verification
- Add focused tests for read-only Loading, Save precedence through every nested read/write stage, concurrent requests, early exits, errors and cleanup.
- Test both Create and Change, including the detail-PUT and fallback-GET paths.
- Check the running app with delayed simulated responses: one central Saving indicator throughout Save, no animated Save-button indicator, and Loading only for independent reads.
- Capture requests to confirm unchanged SAP methods and payloads; perform no live SAP writes.
- Run relevant existing regressions and inspect the latest build checks before reporting completion.
