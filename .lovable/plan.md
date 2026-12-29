# Arrange Notifications before Work Orders in the sidebar

## Current state
- The Operations sidebar group lists **Work Orders** first and **Notifications** second.
- Each module already has its own Actions, Create, Change, and Display children.
- Sidebar visibility is filtered by `hasAccess(item.url)`; route access is separately guarded in `App.tsx`.
- User Management derives its permission screen lists from the same `navSections` data, using screen URLs as permission keys.

## Changes
1. In `src/components/layout/AppSidebar.tsx`, reorder only the first two items in the **Operations** group so **Notifications** appears before **Work Orders**.
2. Keep the existing child order for both modules: Actions, Create, Change, Display.
3. Leave all URLs, icons, active-route matching, expand/collapse behavior, labels, styling, and other sidebar groups unchanged.
4. Do not change `src/lib/roles.ts`, route guards, SAP screen-access handling, User Management permission keys, or any API integration.

## Tests and verification
- Add a focused navigation-order test confirming Notifications precedes Work Orders within Operations, both modules retain their four existing child URLs, and role access still allows or denies the same module URLs.
- Run the focused test and the relevant existing navigation/role tests.
- Check the running sidebar at desktop and mobile widths:
  - Admin/Planner: Notifications appears before Work Orders, with the same children and navigation.
  - Production User: Notifications remains visible and Work Orders remains hidden.
  - Procurement User: neither module appears.
- Confirm User Management still exposes the same Notification and Work Order permission screen keys and that no permission values change.
- Review the latest build result; no database, backend, or SAP changes are required.
