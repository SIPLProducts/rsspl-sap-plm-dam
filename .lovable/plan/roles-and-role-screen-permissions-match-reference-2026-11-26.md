# Roles and Role Screen Permissions – match reference

## Roles tab
- Card titled "Application roles" with a **Create Role** button on the right.
- Table columns: Role, Code, Description, Type (Standard/Custom badge), Users (count of users holding the role), Actions (three-dot menu: Edit, Delete).
- Footer hint: "Assign a role to users from the Users tab. Configure screen access in the Role Screen Permissions tab."
- Empty state when no roles exist (no sample roles are added).

## Create role window
- Title "Create role", text "New roles start with no screen access. Configure them in Role Screen Permissions."
- Fields: Role name (placeholder "e.g. Plant Manager"), Role code (helper "Permanent identifier. Cannot be changed later."), Description (multi-line).
- Cancel and Create role buttons; Create role is disabled until name and code are filled.
- Checks: name and code required, both unique; code is auto-uppercased, letters/numbers/underscore only.
- Edit uses the same window with Role code locked. Delete keeps the existing "role in use" block and confirmation.

## Role Screen Permissions tab
- Card header: shield icon + "Role screen permissions", role dropdown on the right listing "Role name (N users)" with a tick on the selected one; first role preselected.
- Line: "Users without a custom override inherit these permissions."
- Grid: Screen | View | Create | Edit | Delete | Approve | Export, one row per sidebar screen, checkboxes save instantly.
- Empty message when no roles exist, pointing to the Roles tab.

## Unchanged
- Users tab, Create User wizard (role dropdown still lists these roles), Permission Audit; role create/edit/delete and permission changes are logged in the audit list.
- Everything stays on this screen only (lost on reload), same as now.

## Technical details
- `src/lib/userManagement.ts`: `UmRole` gains `code` and `type`; `PERMISSION_ACTIONS` becomes view/create/edit/delete/approve/export; add `validateRole` with tests.
- Split `RolesPermissions.tsx` into `RolesTab.tsx` (table + `RoleDialog`) and `RoleScreenPermissions.tsx`; page passes `users` for counts.
