# Header Plant and Role selectors

## What you will see
- In the top header (left side, next to the sidebar toggle), two compact dropdown buttons styled like the reference: **Plant** and **Role**.
- Look matches your screenshots: white rounded buttons with a down arrow, a simple dropdown list underneath with a checkmark beside chosen items.
- **Plant**: list of "Plant 3601", "Plant 3602"... with checkmarks; several can be ticked. Button shows "Plant 3601" for one or "3 Plants" for several.
- **Role**: single choice (e.g. Admin, Security), selected item highlighted in green with a checkmark. Lists only roles assigned to the ticked plant(s), same pairing as User Management. Unticking a plant removes its roles automatically.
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
