# Message-only SweetAlert popups for Notification actions

## Scope
Apply only to Release Notification / Put in Process, Complete, Postpone, Set Deletion Flag, Reset Deletion Flag, Release Task and Complete Task. Leave Notification Create/Save and every other screen unchanged.

## Confirmed current behavior
The shared Notification action toolbar displays the returned message together with a raw SAP JSON response inside its confirmation dialog. Task action callbacks also display result toasts. SweetAlert2 is not currently installed.

## Changes
1. Replace the post-action SAP response card with one SweetAlert2 result popup containing the respective action's dynamic API message, a success/error indicator, and an OK control. Do not show raw JSON, response fields, or a second action button in the result popup.
2. Keep existing confirmation dialogs and Release API selection before execution. Close only the action confirmation when showing its result; preserve the underlying Tasks popup and restore focus correctly.
3. Use the message returned by each existing action handler verbatim as plain text—not HTML. Never construct a success message from an example notification number or button label.
4. Remove duplicate action-result toasts where the same message is now shown in SweetAlert. Keep distinct refresh warnings visible separately: a confirmed SAP action must not be reported as failed merely because reloading the list or task collection failed.
5. If SAP returns no usable message, retain the existing safe failure/uncertainty feedback rather than inventing a successful result. Unconnected actions remain unconnected.

## Preserve existing functionality
No changes to API settings, endpoints, payloads, selected notification/task IDs, CSRF handshakes, business-success verification, action isolation, duplicate API selection, automatic-refresh behavior, loading guards, or write-retry rules. Dismissing the result popup must never submit another request.

## Technical details
- Add SweetAlert2 with one shared, theme-token-styled result presenter.
- Update the result presentation in `NotificationActionToolbar.tsx` and remove only duplicate action-result feedback from its callers in `Notifications.tsx`.
- Handle focus and overlay ordering for task actions inside the existing Tasks dialog; retain submission protection until the result is safely presented.

## Validation
- Test all seven connected actions with different returned messages and IDs: correct dynamic text, correct success/error state, no JSON response card, and exactly one handler invocation.
- Recheck API-choice, stale-selection, duplicate-submit, failure/uncertainty, and refresh-warning safeguards.
- Verify record and task flows in the browser with controlled SAP responses, including closing the popup, preserved task-dialog interaction, and refreshed status. Do not perform live SAP writes.
- Run regression tests and check the preview diagnostics.
