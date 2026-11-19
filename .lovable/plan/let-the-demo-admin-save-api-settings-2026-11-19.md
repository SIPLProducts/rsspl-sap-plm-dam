# Let the demo Admin save API Settings

## Goal
A demo user who logs in with the **Admin** role can save API Settings, SAP Systems and Middleware again. Other demo roles stay read-only for these settings. Nothing else changes.

## Approach
1. **One real admin account behind the Admin demo login.** I create one admin account in the backend and give it the admin role.
2. **Admin demo button signs in to it.** Clicking "Admin" in Quick Demo Login still opens the dashboard right away. In the background it also signs in to that admin account, so saves are accepted.
3. **Other demo roles** (Planner, Technician, etc.) work as now. If they try to save, they see "You need admin access to change SAP settings."
4. **Logout** signs out of both, as it does now.

## What stays the same
API configurations, payloads, validations, menus, page access, SAP calls, and the email/password login.

## Security note
The admin password is never stored in the app's code. The Admin demo button gets a session from a small backend function. Anyone who can open the login page and click Admin can change SAP settings, which matches how it worked before.

## Technical details
- Backend function `demo-admin-session`: signs in the dedicated admin user using a stored secret password and returns the session. The client calls `supabase.auth.setSession`.
- Seed the admin user and add an `admin` row in `user_roles`.
- `Login.tsx` Admin demo handler: after setting the demo role, call the function and set the session; if that fails, still open the dashboard and show a warning that saving is unavailable.
- No changes to RLS, tables or SAP logic.
- Verify: click Admin demo, save in API Settings, reload, and confirm the value is still there.
