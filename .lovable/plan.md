# Create Notification: dynamic signed-in user ID

## Goal
Send `ZUSER_ID` from the currently signed-in SAP user whenever Create Notification is submitted, without hardcoding or changing other functionality.

## Confirmed current behavior
- The supplied screenshot shows `ZUSER_ID` as a blank header value in the Create Notification template.
- The Create builder overlays only configured keys and does not resolve the signed-in user.
- The screen additionally projects unwrapped requests onto the Create structure; this must retain the new key even when an older template lacks it.
- Create Notification and API Settings Send Request both use `callCreateNotification`.
- The existing SAP session exposes the logged-in user through `getSapSession().user`.

## Changes
1. Read and trim the current SAP session user. Never substitute a template value, connection username, demo role, or another identifier.
2. Add exactly one `ZUSER_ID` at the Create header level, respecting the configured body root. Override blank, stale, or differently cased template keys without adding it to Items, Causes, Tasks, or Activities.
3. Retain the key through the Create screen's structure projection, including templates that do not yet contain it. Do not introduce an editable user-ID box.
4. Resolve and enforce the user again immediately before submission in the shared Create helper, covering both prebuilt screen requests and API Settings tests.
5. When no valid SAP user ID is available, stop before sending and show: “Sign in with your SAP account before creating a Notification.” This follows the existing Work Order user-ID behavior.

## Keep unchanged
- Change Notification, display reads, lookup/F4 requests, and notification status actions.
- Other header values, explicit blanks, dates/times, collection fields, sorting and links.
- Existing validations, POST endpoint selection, authentication, CSRF handling, progress indicators, duplicate-submission safeguards, response interpretation, and no automatic replay of uncertain creates.
- Saved API configurations, QAS data, deployment, and printing. No schema changes are needed.

## Technical details
Keep the mapping in `sapNotificationCreate.ts` at the builder and shared submission boundaries. Adjust the Create structure projection to preserve the canonical header key. If necessary, exclude it only from Create's configured form controls, leaving Change behavior untouched.

## Verification
- Focused tests for trimmed users, blank/stale template overrides, older templates, wrapped requests, prebuilt requests, and a session changed between build and submission.
- Tests that missing, blank, malformed, or non-string users block sending and never use the connection account.
- Payload regression checks proving other headers and all four collections remain unchanged.
- Controlled browser checks for Create Notification and API Settings, including the missing-user message, without creating a live SAP notification.
- Check the latest build results. Live SAP acceptance requires a separately authorized real submission; nothing is published or deployed by this change.
