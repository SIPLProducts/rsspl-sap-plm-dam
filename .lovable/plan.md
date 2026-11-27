# Remove the "Switch Demo Role" dropdown from the header

## What changes
- Remove the "Admin" button and its "Switch Demo Role" menu (Admin, Planner, Production User, Maintenance Technician, Viewer / Auditor, Procurement User) from the top-right header on every screen.
- The theme toggle, Plant/Role selectors and Logout stay exactly as they are.
- Quick Demo Login on the Login page still works; the role chosen there is kept for the session. Screen access per role is unchanged.

## Technical details
- In `src/components/layout/AppLayout.tsx`, delete the `DropdownMenu` block (lines ~54-100) and any now-unused imports/handlers. No changes to `src/lib/roles.ts`, route guards or sidebar filtering.
