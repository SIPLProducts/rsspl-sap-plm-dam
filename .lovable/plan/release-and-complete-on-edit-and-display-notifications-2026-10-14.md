# Release and Complete on Edit and Display Notifications

## Confirmed scope
- **Display means the Notifications list**, as you confirmed; no new detail screen is needed.
- The list already connects Notification Release and Complete to their existing SAP integrations. The Edit screen currently shows disabled, unconnected Release and Complete buttons.
- These are notification-level actions, not Release Task or Complete Task.

## Changes
1. Connect the existing **Release** and **Complete** buttons in the Edit header, keeping their placement and the surrounding layout. Reuse the shared action confirmation and result handling without adding a second selected-notification panel.
2. Keep the Notifications list actions working as they do now, and verify both screens use the same existing action integrations and selected notification number.
3. In Edit, allow actions only for a verified saved notification with write access. Block overlapping Save/task/status actions and stale selections. Require unsaved changes to be saved or discarded before a status action, so a refresh cannot erase entered values.
4. After confirmed success, refresh the selected notification from SAP and update the displayed status. Keep refresh failures separate from the confirmed action result; never retry a write automatically.
5. Preserve the existing confirmation dialogs, explicit Release API choice when multiple candidates exist, and message-only SweetAlert results using the actual SAP response.

## Technical details
- Reuse `sapNotificationPutInProcess.ts` for Release and `sapNotificationComplete.ts` for Complete; do not route either action through Create/Change payload builders.
- Preserve the existing top-level action payloads: Release uses `ACTION: PUT_IN_PROCESS`, Complete uses `ACTION: COMPLETE`, and both use the selected live `QMNUM` with the existing padding behavior. No new fixed endpoints, record numbers, or sample values.
- Reuse `NotificationActionToolbar` confirmation/execution behavior, adding a compact presentation for the Edit header if necessary while leaving list and task presentations unchanged.
- Preserve configured API selection, CSRF handshakes, and success checks requiring an affirmative SAP result matching both the action and notification number.
- Keep Create/Save contracts, task actions, other menu actions, and API Settings unchanged.

## Verification
- Add tests for both actions on Edit and the Notifications list, checking exact existing request shapes, selected IDs, one write per confirmation, SAP response messages, and fresh status readback.
- Cover missing/ambiguous configurations, failed verification, unsaved edits, overlapping actions, stale selection, SAP rejection, uncertain responses, and refresh failure.
- Check button placement, confirmation dialogs, and result handling in the browser with controlled SAP responses; run relevant regression tests and review preview errors.
- Do not perform live SAP writes during verification. Actual live SAP completion remains unverified unless a controlled write is separately authorized and reachable.