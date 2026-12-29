# Add Confirmations to the sidebar

## Confirmed findings
- Operations currently contains an expandable **Order Confirmation** item at `/order-confirmation` with only **Display** and **Cancel Confirmation** beneath it.
- The application already has all three screens: `/order-confirmation`, `/order-confirmation/display`, and `/order-confirmation/cancel`.
- Sidebar visibility and route guarding already use the same `/order-confirmation` access prefix. Notifications and Work Orders provide the requested expandable-module pattern.
- User Management derives its screen list and groups from the sidebar navigation.

## Changes
1. Rename the Operations menu item from **Order Confirmation** to **Confirmations**, retaining its current `/order-confirmation` address, icon, position, and expandable behavior.
2. Give **Confirmations** three child screens in this order:
   - **Order Confirmation** → `/order-confirmation`
   - **Display** → `/order-confirmation/display`
   - **Cancel Confirmation** → `/order-confirmation/cancel`
3. Match Notifications and Work Orders: the parent remains clickable, the main screen has an exact-path child match, and Display/Cancel retain their existing active-state matching.
4. Preserve all page components, routes, role access, saved role assignments, validations, API integrations, and screen functionality. Do not add a separate or duplicate Confirmations section.

## Technical details
- Change only the navigation catalog in `src/components/layout/AppSidebar.tsx`: add the main-screen child and rename the parent item.
- Leave `src/App.tsx`, `src/lib/roles.ts`, route guards, page implementations, and SAP helpers unchanged.
- User Management will derive a **Confirmations** group containing the three existing route keys; do not modify saved permissions or access evaluation.
- Extend the focused sidebar navigation tests to cover the new parent, child order, exact main-screen match, unchanged role access, and derived User Management keys.

## Verification
- Run the focused sidebar and related role-permission tests.
- Check desktop and mobile navigation for Admin, Planner, Technician, and Viewer; confirm Production User and Procurement User still do not receive the module.
- Open all three child links and confirm the correct existing screens, active states, expansion behavior, and mobile menu behavior.
- Review the latest build result. Make no live SAP writes and no QAS deployment.
