# User Management – match reference layout

## What changes
- **Header**: icon tile + "User Management" title, subtitle "Manage application users, plant access, roles and acting SAP User IDs.", Create User button on the right (opens existing wizard).
- **Tabs (only 4)**: Users, Roles, Role Screen Permissions, Permission Audit. Plain text pill tabs, no icons/counts.
  - Removed tabs: Create User, Edit User, Departments, Designations, Plant Assignments.
- **Users tab**: card "Application users (N)" with one search box ("Search name, user ID, SAP user, email or plant"), All roles and All statuses dropdowns.
  - Columns: Name, Application User ID, Role (outlined badge), Acting SAP User ID, Approval Level, Plants, Status (filled Active / soft Inactive badge), SAP Provisioning ("Not Provisioned" until SAP is connected), Actions (three-dot menu with Edit, Reset Password, Delete).
  - Empty values show "—". No sample data.
- **Roles tab**: existing role list/create form only.
- **Role Screen Permissions tab**: existing per-role screen permission grid, with a role picker.
- **Permission Audit tab**: existing audit history list.

## Kept as-is
- Create User wizard, edit form (opens from the row menu, shown in place of the list with a Back button), reset password and delete confirmations, validations, in-memory data.
- Departments/Designations/Plant data stays in state so the wizard dropdowns keep working.

## Technical details
- `src/pages/UserRoleManagement.tsx`: new header, 4-tab list, edit mode rendered conditionally inside Users tab.
- `src/components/user-management/UserList.tsx`: new filters, columns, DropdownMenu actions.
- `RolesPermissions.tsx`: split into `RolesList` and `RoleScreenPermissions` exports (same logic).
- Theme tokens only; no backend or SAP changes.
