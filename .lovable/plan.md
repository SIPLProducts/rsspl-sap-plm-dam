# Keep created roles visible in the Roles table

## What is wrong
After SAP confirms a new role, the app only keeps it in the page's temporary memory. SAP has no "list roles" service, so as soon as the page is reloaded, reopened, or the user switches screens, the Roles table goes back to "No roles yet" and the screen access assigned to the role is lost.

## What will change
- Every role that SAP confirms as created or updated (name, description, role code, and assigned screens) is saved in the app's own database.
- The Roles table loads these saved roles whenever User Management opens or Refresh is clicked, so the role and its "Screen Permissions" count always show.
- Deleting a role removes it from the saved list too.
- Roles found on users returned by SAP (for example ADMIN, APPROVER) that are not yet saved are also shown in the table, with no screens assigned, so the table reflects SAP's roles.
- Create/Edit still only save after SAP replies SUCCESS/TRUE. SAP requests, payloads, Swal messages and the user screens stay exactly as they are.

## Technical details
- New table `um_roles` (code unique, name, description, screens text[], updated_at) with RLS: read for signed-in users, write for admins (existing demo-admin session via `withDemoAdmin`).
- `userManagementService.ts`: `loadSavedRoles`, `upsertSavedRole`, `deleteSavedRole`.
- `UserRoleManagement.tsx`: load roles before users so user role IDs resolve; persist in RolesTab onSave and role delete; merge ZROLE codes from Display Users.
- Add a test for merging saved roles with SAP user role codes.
- Publish afterwards so the live site gets the fix.
