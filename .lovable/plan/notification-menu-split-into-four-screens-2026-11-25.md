# Notification menu split into four screens

## What you will see
In the sidebar, **Notifications** becomes an expandable parent with four children:

```text
Notifications
  ├─ Notification Actions   (list with Release, Complete, Put in Process, Postpone, Set/Reset Deletion Flag)
  ├─ Notification Create    (create form)
  ├─ Notification Change    (enter number -> edit form)
  └─ Notification Display   (enter number -> read-only form)
```

- The parent stays open and highlights the active child; collapsed sidebar still shows the bell icon.
- **Notification Actions**: today's list page (filters, counters, charts, table, selected-record actions) under a clearer heading and grouped action toolbar.
- **Create / Change / Display**: the existing screens, each with a consistent page header (title, short description, breadcrumb "Notifications / <screen>") and a quick switcher between the four screens.
- Number-entry pages for Change/Display get a centered, card-style lookup with a recent-number hint area kept as-is.

## What does not change
All SAP calls, payloads, validations, confirmations, role permissions, Save/verification logic and table columns stay exactly as they are. Old links (`/notifications`, `/notifications/:number`, `/notifications/:number/display`) keep working.

## Technical details
- `AppSidebar.tsx`: add optional `children` to nav items; render Notifications as a collapsible sub-menu (`SidebarMenuSub`), auto-open when path starts with `/notifications`. Role filtering applies to children via existing `hasAccess`.
- Routes: add `/notifications/actions` (renders existing `Notifications` page); `/notifications` redirects there. Create = `/notifications/create`, Change = `/notifications/edit`, Display = `/notifications/display` (existing routes reused).
- New small `NotificationPageHeader` component (breadcrumb + title + segmented links) used in `Notifications.tsx`, `NotificationNumberEntry.tsx`, `CreateNotification.tsx` — presentation only, semantic tokens.
- Ensure `roles.ts` grants access to `/notifications/actions` wherever `/notifications` is allowed.
- No changes to `src/lib/sap*` files.
