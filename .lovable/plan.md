# Restore Quick Demo Login

## Root cause
The last change (to fix "Failed to save" on SAP settings) added two checks:
1. The demo role buttons on the login page refuse to work unless an email/password sign-in already exists, showing "Sign in first".
2. Every page is locked behind a real account sign-in, so a demo login alone sends you back to the login page.

No accounts exist yet, so the demo login can never get past these checks.

## Fix
- Demo role buttons work again straight away, with no email or password, just like before. They set the chosen role and open the dashboard.
- The page lock lets you in if you have a real sign-in **or** an active demo login.
- Logout clears both the demo login and any real sign-in.
- Email/password sign-in and "Create an account" stay available.

## Unchanged
Roles, menus, page permissions, SAP calls, and all business logic stay as they are. Saving SAP settings (Middleware, SAP Systems, API Settings) still needs a real admin sign-in, because the database only accepts those saves from a signed-in admin. A demo-only user still gets the clear message "You need to be signed in with admin access to change SAP settings."

## Technical details
- `Login.tsx` `handleDemoLogin`: remove the session requirement; set role via existing `src/lib/roles.ts` and a `demo_session` localStorage flag, then navigate.
- `AuthGate.tsx`: allow when Supabase session exists or `demo_session` flag is set; keep SAP config fetch only for real sessions.
- Logout in `AppLayout`/`HeaderBanner`: also remove `demo_session`.
- Verify in the browser: click Admin demo login, land on the dashboard, reload stays in, Logout returns to login.
