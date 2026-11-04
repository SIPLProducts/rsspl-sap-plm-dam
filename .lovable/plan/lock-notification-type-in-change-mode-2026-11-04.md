## Lock Notification Type in Change mode

In Edit (Change) and Display of the Notification screen, the Notification Type box and its picker button become locked. The value loaded from SAP stays shown and is sent to SAP exactly as before. Create is unchanged.

### Technical details
- `src/pages/CreateNotification.tsx`, `workspaceFields.type`: add `disabled={isEditMode}` (and `readOnly`) to the `notification-type` Input, and `disabled={isEditMode || notifTypeOptionsLoading}` to the picker trigger button.
- No changes to state, payload (`QMART: snapshot.notifType`), validation or API calls.
