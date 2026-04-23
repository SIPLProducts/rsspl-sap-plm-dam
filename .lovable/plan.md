

## Demo Role-Based Access for Client Showcase

Add a lightweight, client-side **role system** so you can demo different user personas during client meetings. Roles are picked at the Login page (one-click demo accounts), stored in `localStorage`, and used to filter the sidebar navigation and hide create/edit buttons on restricted pages.

No backend, no real auth — pure demo flow that you can flip in seconds in front of a client.

---

### Demo Roles

| Role | Sidebar Sections Visible | Allowed Actions |
|------|-------------------------|-----------------|
| **Admin** | Everything (current behavior) | Full CRUD on all modules |
| **Planner** | Dashboard, Work Orders, Notifications, Order Confirmation, Maintenance Plans, Task Lists, BOM, KPIs | Create/Edit Work Orders & Notifications, plan maintenance |
| **Production User** | Dashboard, Notifications | **Only** Create / Edit / List Notifications (no Work Orders, no Equipment) |
| **Maintenance Technician** | Dashboard, Work Orders, Notifications, Equipment, Calibration Due, Maintenance Due, Order Confirmation | Update work orders, create notifications, view equipment |
| **Viewer / Auditor** | Dashboard, Work Orders, Notifications, Equipment, all KPIs | **Read-only** — no create/edit buttons anywhere |

---

### What changes on the Login page

A new **"Quick Demo Login"** panel below the form showing 5 role cards (icon + role name + one-line description). Clicking a card:
1. Fills `userId` with a demo ID (e.g. `PROD01`, `PLAN01`)
2. Saves the selected role to `localStorage` under `demo_user_role`
3. Logs in instantly and navigates to `/`

The normal username/password login defaults to **Admin** role for backward compatibility.

---

### What changes inside the app

1. **Sidebar** (`AppSidebar.tsx`) — reads `demo_user_role` and filters `navSections` so restricted users only see allowed items. Section headers auto-hide if all their items are hidden.
2. **Header / Top bar** — small role badge ("Logged in as: Production User") with a **Switch Role** dropdown so you can change persona live during the demo without logging out.
3. **Page-level guards** on these pages:
   - `Notifications.tsx`, `WorkOrders.tsx`, `EquipmentPage.tsx`, etc. — hide the "Create" button for Viewer role
   - `WorkOrders.tsx` — redirect to `/` if Production User opens it directly
4. **Route guard** — a tiny `<RoleRoute>` wrapper around restricted routes in `App.tsx` that redirects unauthorized roles to Dashboard with a toast.

---

### Technical Details

- **Role store**: new file `src/lib/roles.ts` exports `DEMO_ROLES`, `getCurrentRole()`, `setCurrentRole()`, `hasAccess(path)`, and a `useRole()` React hook backed by `localStorage` + a custom event for live updates.
- **Permission map**: a single object `ROLE_NAV_ACCESS: Record<RoleId, string[]>` listing allowed URL prefixes per role. Sidebar filters via `hasAccess(item.url)`.
- **No DB / no Supabase auth** — explicitly a demo flow. Switching roles is instant and resets on logout.
- **Visual**: role cards on Login use the existing glass-morphism style and lucide icons (`Shield`, `ClipboardList`, `Bell`, `Wrench`, `Eye`).
- **Backward compatible**: if no role is stored, defaults to Admin (current behavior unchanged).

```text
Login Page
 ├── Standard form (defaults → Admin)
 └── Quick Demo Login
      ├── [Admin]            → full access
      ├── [Planner]          → WO + Notif + Planning
      ├── [Production User]  → Notifications only
      ├── [Technician]       → WO + Notif + Equipment
      └── [Viewer]           → read-only everywhere
```

