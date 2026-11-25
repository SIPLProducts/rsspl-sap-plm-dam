# User Management – UI first

The full User Management screens get built now. They are layout and forms only, so nothing is saved yet and nothing is sent to SAP. Saving and SAP sync come in a later step, once you share the SAP user APIs.

## Screens (tabs inside the User Management page)
1. **User List**: search by User ID, Name, Department, Designation and Email. Filters for Role, Plant and Active/Inactive. Sortable columns, pagination, and row actions: Edit, Reset Password, Delete.
2. **Create User**: sections for Identity (User ID, Username, SAP User ID, Name, Email, Phone), Access (Roles, Plants), Organisation (Department, Designation), Password with confirm, and Status. Fields check themselves as you type (required, email format, password strength, matching confirm).
3. **Edit User**: the same form, loaded from the selected user. User ID and SAP User ID cannot be changed.
4. **Roles & Permissions**: a list of roles plus a grid of screens × View / Create / Edit / Delete / Execute checkboxes. The list of screens comes from the sidebar menu, so nothing is hardcoded.
5. **Departments** and 6. **Designations**: simple lists you can add to, edit and delete from.
7. **Plant Assignments**: pick a user, then tick the plants they can use. Plants come from the app's existing plant list.
8. **Audit History**: a read-only table of operation ID, action, user, done by, time, status and SAP message, with filters.

- Every screen starts empty, with a clear "nothing here yet" message.
- Pop-up confirmations and messages use the same style as the rest of the app, for example "Delete user?".
- Save buttons show "Saved on this screen only – SAP sync not connected yet". This way nobody thinks a user was really created.
- Reset Password and Delete open confirmation pop-ups that explain SAP will be updated first once it is connected.
- Works on phones and desktop, with the same look as the rest of the app.

## Not in this step
- No database tables, sign-in changes, backend functions or SAP calls.
- Demo login and access rules stay as they are.
- Data typed into these screens is kept only until the page is reloaded.

## Technical details
- Split `src/pages/UserRoleManagement.tsx` into a tabbed shell. The pieces go under `src/components/user-management/`: UserList, UserForm, RolesPermissions, SimpleMasterList (shared by Departments and Designations), PlantAssignments, AuditHistory.
- Shared types and validators go in `src/lib/userManagement.ts`, with unit tests for the validation rules. Later the in-memory state can be replaced by backend calls without changing the screens.
- The permission screen list comes from the sidebar menu items. Plants come from the existing plant list used by Plant F4.
