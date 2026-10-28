# Make the Revision box editable (type only, not sent to SAP)

## Cause
The Revision box is a locked placeholder. Your Create Notification API has no revision field, so the app shows the box read-only with the hint "No mapped API field is available".

## Change
- On **Create** and **Edit Notification**, Revision becomes a normal text box you can type in.
- The value stays on screen only. It is **not** sent to SAP, and Create/Save requests stay exactly the same.
- **Display Notification** keeps Revision read-only.
- The other placeholder boxes (End date/time, Breakdown Duration, Unit) stay as they are.

## Technical details
- `NotificationWorkspace.tsx`: add optional `revisionEditable` and `revisionValue` / `onRevisionChange` props. When `referenceField('Revision')` has no mapped field and editing is allowed, render an editable `Input` bound to those props. The other labels keep the existing read-only fallback.
- `CreateNotification.tsx`: hold Revision in local UI state only, kept out of `formData` and request builders. Pass `revisionEditable` when the screen is not Display.
- Add one test: Revision is editable on Create, read-only on Display, and absent from the Create payload.
