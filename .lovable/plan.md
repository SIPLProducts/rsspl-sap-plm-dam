# Header Plant/Role from the logged-in User ID, and screens by selected role

## What you will see
- **Sign in with a User ID:** the Plant list shows only the plants SAP returns for that user at login. The Role list shows only the roles assigned to the ticked plants. No other plants or roles appear.
- **Screens follow your choice:** the sidebar, and which pages open, show only the screens the selected role allows. Change the role and the sidebar updates straight away. Opening a screen the role does not allow sends you to the Dashboard. The Dashboard stays available to everyone.
  - If the selected role is ADMIN, every screen shows.
  - Otherwise the screens are that role's activities in the SAP login reply. If SAP sends none, they are the screens assigned to that role in User Management → Roles.
  - If you tick several plants, roles with the same name are merged.
- **Fresh data each time:** when you sign in again, the plants and roles are read again from SAP, so changes made in SAP appear.
- **Quick Demo Login and email sign-in:** these accounts have no User ID assignments, so they behave as today: demo roles keep their existing screen access, and the Plant list comes from the Plant list.
- Logout, the theme button, User Management, and everything sent to SAP stay the same.

## Technical details
- `sapLogin.ts` parse: also store `roleActivities: { werks, role, activities[] }[]` (from PLANTS[].ROLES[].ACTIVITIES) in `sap_session`. Existing `plants/roles/activities/plantRoles` stay as they are.
- `headerContext.ts`: add `activeActivities(session, selection, savedRoles)`. It returns `'*'` for ADMIN, otherwise the activities of the selected role across the selected plants, falling back to the screens saved in `um_roles` for that role code. When the selection changes, it fires a `header-context-change` event.
- `roles.ts` `hasAccess` (SAP branch): use the header selection's activities, falling back to the current session-wide `activities` when nothing is selected. `AppSidebar` and the route guard re-render on the new event. Demo/email branch unchanged.
- `HeaderPlantRoleSelector`: SAP sessions use only `plantRoles` (no Plant list); saved role screens are loaded once from `savedRoles`.
- Update the `src/lib/AGENTS.md` header rule (selection now drives screen access for SAP sessions only; payloads unchanged). Add tests for role-scoped access, ADMIN, fallback to saved role screens, and pruning.
