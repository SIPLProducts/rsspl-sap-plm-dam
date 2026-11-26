# Edit Role — connect to SAP

## What changes
- Clicking the pencil (or "Screens (N)") on a role opens the "Edit Role" popup already filled with the role's name, description and picked screens. Name is shown; the role code stays fixed.
- Clicking **Save** sends the update to SAP using your "Edit Role In User Management" setting (active PUT on `/pr/login/login`):
```text
{ "EDIT": { "ROLE": <role code>, "ROLE_DES": <Role Description>,
  "ACTIVITY": [ { "ACTIVITY": <screen code> }, ... ] } }
```
  - Same mapping as Create Role: one ACTIVITY per picked screen, screen address in capitals (e.g. NOTIFICATIONS_CREATE), no RELEASE_CODE.
- **Success** (STATUS SUCCESS or TRUE): SweetAlert shows SAP's message, the popup closes and the role row updates in the Roles list (new description and Screens count).
- **Failure**: SweetAlert error with SAP's message; popup stays open with your changes and the list is not changed. Never resent on its own.
- Save shows "Saving…" and can't be pressed twice.

## Unchanged
- Create Role, Delete Role, Users screens and their SAP connections, validations, demo login. No SAP roles list API exists yet, so the list updates from the confirmed edit; roles still disappear on reload.

## Technical details
- Both Create and Edit settings are active PUTs on the same address, so either setting is used and the body's CREATE/EDIT key tells SAP which action it is.
- `userManagementService.ts`: `buildEditRolePayload`, `editRole()` reusing the Create Role transport and SUCCESS/TRUE reply parsing (with "updated" default messages).
- `RoleDialog.tsx`: when editing, call `editRole` with Swal results before saving locally.
- Tests for EDIT payload shape (no RELEASE_CODE) and update reply parsing; update the Create Role AGENTS rule to cover Edit.
