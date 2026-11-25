# Clear User Management sample data and rename menu

## What changes
- Users tab starts empty: the 4 sample users (Rajesh Kumar, Priya Sharma, Suresh Patel, Anita Desai) are removed.
- Roles tab starts empty: the 4 sample roles (Admin, Manager, Technician, Viewer) are removed.
- Tab counters show Users (0) and Roles (0); the tables show a short "No users yet" / "No roles yet" message instead of blank space.
- Sidebar item "User & Roles" under Administration is renamed to "User Management" (same address, same icon). The page heading changes to "User Management" to match.

## What stays the same
- Create User / Create Role buttons, dialogs, fields, search, plant filter, edit and delete work as before.
- Permission list and plant list used by the forms stay unchanged.
- No backend tables, APIs, sign-in, demo roles or access rules are touched. (These sample records were only built into the screen, not stored anywhere.)

## Technical details
- `src/pages/UserRoleManagement.tsx`: set `initialUsers` and `initialRoles` to `[]`; add empty-state rows in both tables; update title text.
- `src/components/layout/AppSidebar.tsx`: change title `'User & Roles'` to `'User Management'`.
