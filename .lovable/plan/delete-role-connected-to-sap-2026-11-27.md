# Delete Role connected to SAP

## What changes
- The Delete (bin) button in User Management → Roles sends the role to SAP before removing it.
- Flow: the "Role in use" check stays → your existing confirmation popup → SAP request → result popup.
- The role is sent exactly as saved, with spaces and capitals kept, e.g. `{"DELETE":{"ROLE":"Scm Head"}}`.
- **Success** (SAP replies STATUS SUCCESS or TRUE): a success popup shows SAP's message (e.g. "Role Scm Head deleted successfully"). The role is removed from the saved roles, and the table reloads once you click OK.
- **Failure**: an error popup shows SAP's message. The role stays in the table and on the saved list. The request is not sent again automatically.
- A Permission Audit entry records Success or Failed with SAP's message.
- The Delete button is disabled while the request runs, so it can't be clicked twice.

## Technical details
- `userManagementService.ts`: add `buildDeleteRolePayload(code)` → `{ DELETE: { ROLE: code.trim() } }`, plus `deleteRole()`. It reuses the Create/Edit Role transport (the active PUT to `/pr/login/login`, `isCreateRoleConfig`) and `parseCreateRoleReply`, with "deleted" wording.
- `UserRoleManagement.tsx` `deleteRole`: call the SAP delete with `r.code ?? r.name`. Only on ok: `deleteSavedRole`, reload roles, then Swal success. Otherwise: Swal error.
- Tests: the payload keeps "Scm Head" as is, SUCCESS counts as deleted, and FALSE or an error reply does not.
- Update the AGENTS.md User Management role rule to cover Delete.
