# Show "Put in Process Again" only for Completed notifications

## Change
- The "Put in Process Again" button appears only when the selected notification's status is Completed (SAP status NOCO).
- With no selection, or any other status (Outstanding, In Process, Postponed, etc.), the button is hidden.

## Unchanged
- What the button does when shown, its API and request.
- All other buttons and their behavior.

## Technical details
- `src/components/shared/NotificationActionToolbar.tsx`: filter out `PUT_IN_PROCESS_AGAIN` from the action list unless the `status` prop contains the token `NOCO` (case-insensitive, split on commas/spaces). The Notifications page already passes the selected row's status.
- Update `src/test/NotificationPutInProcessAgain.test.tsx`: shown with status "NOCO" and works; hidden with "NOPR, ORAS" and with no selection.
