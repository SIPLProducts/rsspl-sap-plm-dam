# SAP Login on the Login screen

## What changes
- On the login page shown in your screenshot, the "EMAIL" box is relabelled **USER ID** (placeholder "Enter your User ID", plain text instead of email type). The rest of the page (Remember me, Forgot password, Sign In, Create an account) looks the same.
- The main sign-in box accepts a **User ID** (e.g. TESTUSER) and password. Sign In sends them to SAP through your "Login API" setting (active POST on `/pr/login/login`):
```text
{ "LOGIN": { "USER": <User ID>, "PASSWORD": <password> } }
```
- Checks before sending: User ID and password are required; User ID is trimmed and sent in capitals. The Sign In button shows a busy state and can't be pressed twice.
- **Success** (SAP returns the user, with STATUS ACTIVE): a SweetAlert "Welcome, <First Last>" message, then you go to the right screen.
- **Failure** (no user returned, SAP error message, STATUS not ACTIVE, or SAP unreachable): SweetAlert error with SAP's message; you stay on the login page. Never resent on its own.

## Role and screen access after login
- The signed-in user, their plants and roles are kept for the session (password is never stored).
- SAP role **ADMIN** → full access, as the Admin demo role has today (including saving SAP settings).
- Any other role → only the screens listed in that user's role ACTIVITIES (the screen codes the Roles tab sends, e.g. NOTIFICATIONS_CREATE). The sidebar and page guard use this list.
- If a non-admin user has no screens listed, they only see the Dashboard.
- After login you land on the Dashboard if allowed, otherwise the first screen they can open.
- The header shows the SAP user's name; Logout clears the SAP session.

## Unchanged
- Quick Demo Login buttons and their roles.
- Email sign-in: an entry containing "@" still signs in with email as today.
- All other screens, SAP integrations and User Management.

## Technical details
- `src/lib/sapLogin.ts`: `isLoginConfig` (active POST to */pr/login/login whose body template has a `LOGIN` key, so it is never confused with Create/Edit/Delete User POSTs), `buildLoginPayload`, `parseLoginReply`, `sapLogin()` via `callSapViaProxy` with CSRF; session saved as `sap_session` in localStorage (user, names, plants, roles, activity codes).
- `roles.ts`: `hasAccess` checks `sap_session` first: ADMIN → `*`; otherwise maps allowed screen paths using `screenActivityCode`. Demo roles stay as they are.
- `Login.tsx`: route non-email entries to `sapLogin`, keep email/demo paths; Swal messages.
- `AuthGate`: accept `sap_session`; logout clears it.
- Tests: payload shape, reply parsing (success/inactive/error), activity → screen access; AGENTS rule for the Login API.
