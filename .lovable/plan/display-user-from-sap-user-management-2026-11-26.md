# Display User from SAP (User Management)

## What you will see
- The Users table loads real users from SAP when User Management opens (and via a Refresh button), instead of starting empty.
- Each row gets a "View" (eye) action that opens a read-only details window: User ID, First/Last Name, Display Name, Email, Contact, Status, and the Plant-Role list. Passwords are never shown.
- SAP success/error messages appear in SweetAlert popups (e.g. "2 users loaded" or SAP's error text). If no Display User API is set up, a clear message says so.
- After a successful Create or Edit, the list re-reads from SAP.

## Behavior
- SAP returns one row per user + plant + role; rows with the same ZUSER are combined into one user with multiple plant-role pairs.
- Blank SAP values show blank; nothing is filled with defaults.
- Existing Create/Edit wizard, validations, roles and permissions tabs stay unchanged.

## Technical details
- `userManagementService.ts`: `isDisplayUserConfig` = active GET to a `*/pr/login/login` address; `fetchUsers()` calls it through the existing SAP proxy (no CSRF, no body unless configured).
- `userManagement.ts`: `parseDisplayUsersReply` mapping ZUSER/ZFIRST_NAME/ZLAST_NAME/ZEMAIL/ZCONTACT/ZSTATUS/ZWERKS/ZROLE, grouping by ZUSER; ZPASSWORD/ZCONFPSWD discarded.
- `UserRoleManagement.tsx`: load on mount + Refresh, View dialog (read-only), refresh after create/edit success.
- Tests using the provided 2-user sample; AGENTS.md rule for identifying the Display API by GET address.
