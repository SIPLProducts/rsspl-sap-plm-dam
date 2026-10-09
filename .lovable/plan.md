# Clean Notification confirmation popup

## Scope
Redesign only the confirmation popup shown in your screenshot. Leave the final response SweetAlert, Create/Save, other screens, and all action behavior unchanged.

## Presentation changes
- Use a compact, professional layout: action icon and title, selected notification number (and task number when applicable), optional record description, one clear confirmation question, and aligned Close/action buttons.
- Remove app-added “SAP” wording from confirmation questions, waiting text, deletion explanations and unavailable-action notices in this popup.
- Keep confirmation text tied to the selected action and live notification/task numbers. Do not show an invented success or API response before the action runs.
- Hide the redundant Release API label/name when exactly one eligible API exists; retain its automatic selection internally.
- When multiple Release APIs exist, retain the required selector and configured names/system labels so the correct destination remains distinguishable. Show a clear unavailable notice when none exists.
- Reuse existing colors, typography and buttons, with consistent spacing, readable wrapping and no nested response card.

## Technical boundaries
Update only confirmation presentation in `NotificationActionToolbar.tsx` and related tests. Preserve handlers, selected IDs, API selection/revalidation, payloads, CSRF, success verification, loading/duplicate-submit guards, cancellation and refresh behavior. Do not rewrite API-provided messages or saved configuration names. The final dynamic response popup remains unchanged.

## Verification
- Check each connected Notification/task confirmation with changing record IDs and descriptions, including long text.
- Verify single, multiple and zero eligible Release API states; separate Task and Notification Release choices must remain intact.
- Confirm cancellation sends no request, submission sends one request with unchanged arguments, and the final response still displays the original dynamic message.
- Run relevant regression tests and inspect the popup in the browser; no live SAP writes are required.