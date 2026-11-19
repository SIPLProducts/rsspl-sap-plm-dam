# Fix "Failed to save: Unknown error" on SAP API Settings

## Why it happens
The SAP settings (APIs, SAP Systems, Middleware) were recently locked down so only a signed-in **admin** can change them, and only signed-in staff can read them. But the app's login screen is still the demo role picker — it never actually signs anyone in. So every Save is rejected by the database as "not allowed". The screen shows "Unknown error" because the rejection message isn't passed through to the toast.

## Fix
1. **Real sign-in on the login page** (email + password), keeping the current Pulse look, plant photos and layout. The demo role picker stays only for choosing the screen persona after sign-in.
2. **Admin role**: new accounts get the "user" role automatically (already set up). Your account (kvvk kunchala's email) is promoted to admin so you can save settings.
3. **Sign out** in the header; protected pages redirect to login when signed out.
4. **Clear error messages**: Save failures on APIs, SAP Systems and Middleware show the real reason (e.g. "You need admin access to change SAP settings") instead of "Unknown error".
5. Nothing else changes: SAP calls, payloads, proxy behavior and all screens stay as they are.

## Technical details
- `supabase.auth.signInWithPassword` / `signUp` in Login page; `AuthProvider` with `onAuthStateChange` before `getSession`; route guard.
- Insert `admin` row into `user_roles` for the requesting user's account after they sign up.
- Error helper that reads `error.message` from PostgrestError objects (not only `Error` instances) in `MiddlewareTab.tsx`, `SapSystemsTab.tsx`, `SapIntegration.tsx`; map RLS code `42501` to the admin-access message.
- Email confirmation stays on (default).
