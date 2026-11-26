# Roles and Screen Permissions — match reference

## What changes
**Roles tab (Role Management card)**
- Title "Role Management" with a dark "+ Add Role" button on the right.
- Table columns: Role Name (shown as a rounded pill), Role Description, Screen Permissions (a "Screens (N)" button with shield icon), Actions (pencil edit + red trash delete icons, no dropdown menu).
- Clicking "Screens (N)" opens the same dialog as Edit.
- Removed columns: Code, Type, Users. Delete still blocked when a role is in use.

**Add / Edit Role dialog**
- Title "Add New Role" / "Edit Role".
- Fields: Role Name * (placeholder "Enter role name"), Role Description textarea (placeholder "Enter role description"). Role Code field is removed from view; a code is created automatically from the name and stays unchanged on edit, so existing user-role links keep working.
- Screen Permissions section: "X of N assigned" counter, helper text "Select which screens this role can access", Select All / Deselect All buttons.
- Two-column grid of screen tiles built from the sidebar screens. Each tile toggles on click: assigned tiles are highlighted with a check, unassigned show the X icon.
- Scrollable body, footer with Cancel and dark Save (with save icon).
- Saving a role stores its selected screens (as View access) together with name/description.

**Tabs**
- The separate "Role Screen Permissions" tab is removed, since screen assignment now lives inside the role dialog (as in the reference). Users, Roles and Permission Audit remain; audit entries are still recorded for role and screen changes.

## Preserved
- Users list, Create/Edit/Display/Delete User and their SAP connections, demo login, sidebar, demo access rules. Role data stays on-screen only, as today.

## Technical details
- `RolesTab.tsx`: new table layout and icon actions.
- `RoleDialog.tsx`: rewritten with screen tile grid; screens list moved into a shared helper reused from `RoleScreenPermissions` logic (sidebar `navSections`, deduped).
- `userManagementRoles.ts`: auto-derive code from name when absent; validation requires name only (still unique); add helper to set a role's screen list. Update existing tests and add tests for code derivation and Select All/Deselect All counts.
- `UserRoleManagement.tsx`: drop the Role Screen Permissions tab trigger/content; pass permission updates through role save.
