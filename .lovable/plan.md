# Header Plant and Role selectors

## What you will see
- In the top header (left side, next to the sidebar toggle), two compact dropdown buttons styled like the reference: **Plant** and **Role**.
- **Plant**: multi-select with search, Select All, and checkmarks. Button shows "Plant 3601" for one plant or "3 Plants" for several.
- **Role**: lists only the roles assigned to the currently selected plant(s), same plant-role pairing as in User Management (e.g. "3210 - ADMIN"). If a selected plant is removed, its roles drop out automatically.
- Selections are remembered for the session and cleared on Logout.
- Theme toggle, Logout and the existing demo role switcher stay as they are.

## Where the values come from
- SAP User ID login: plants and their roles from the SAP login reply (PLANTS -> ROLES).
- Demo login / email login (no SAP plant data): Plant list from the same SAP Plant F4 used in User Management; Role shows the current demo role only. No dummy values.

## Not changed
- Screen access, permissions, sidebar filtering, SAP APIs and payloads, login flows. The header selection is display/context only for now.

## Technical details
- `sapLogin.ts`: additionally keep `plantRoles: {werks, role}[]` in the session (existing `plants`/`roles`/`activities` unchanged).
- New `src/components/layout/HeaderPlantRoleSelector.tsx` reusing the Popover/Command multi-select pattern from `PlantRolePicker.tsx` and `useSapPlants`.
- New `src/lib/headerContext.ts` (sessionStorage) for selected plants/role; cleared in `handleLogout`.
- Mount in `AppLayout.tsx` header; mobile shows compact buttons.
- Small tests for role filtering by selected plants and pruning.
