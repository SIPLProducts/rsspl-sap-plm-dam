# Create Role — connect to SAP

## What changes
- Clicking **Save** in the "Add New Role" popup now sends the role to SAP using your "Create Roles In User Management" setting (active PUT on `/pr/login/login`).
- Request sent:
```text
{ "CREATE": { "ROLE": <role code>, "ROLE_DES": <Role Description>,
  "ACTIVITY": [ { "ACTIVITY": <screen code> }, ... ] } }
```
  - ROLE = the role code made from the Role Name (e.g. "Gate Entry" -> GATE_ENTRY).
  - ROLE_DES = Role Description.
  - ACTIVITY = one entry per screen picked in the popup. No RELEASE_CODE key.
  - Screen code = the screen's address in capitals (e.g. Notification Create -> NOTIFICATIONS_CREATE).
- **Success** (SAP STATUS is SUCCESS or TRUE): a SweetAlert popup shows SAP's message, the popup closes, and the role appears in the Roles list.
- **Failure**: a SweetAlert error popup shows SAP's message; the popup stays open with your entries, and nothing is added. A failed save is never sent again on its own.
- Save button shows a busy state and can't be pressed twice.
- If no matching setting is active, an error popup says so and nothing is added.

## Unchanged
- Editing an existing role, deleting roles, users screens and their SAP connections, validations, demo login.
- There is no SAP "list roles" API yet, so "refresh" means the new role is added to the on-screen list after SAP confirms; roles still disappear on reload.

## Technical details
- `userManagementService.ts`: `isCreateRoleConfig` (active PUT to */pr/login/login), `buildCreateRolePayload`, `createRole()` via existing proxy/CSRF transport, `isRoleSuccess` (SUCCESS/TRUE).
- `RoleDialog.tsx`: async save for new roles with Swal results; `RolesTab`/page wiring unchanged otherwise.
- Tests for payload shape (no RELEASE_CODE, screen codes) and success parsing; AGENTS rule for identifying the API by method + address.
