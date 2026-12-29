# Make User Management work for assigned non-admin roles

## Confirmed findings
- `/user-management` is protected by the shared role guard. For SAP users, access comes from the selected plant/role activities; saved `um_roles` screens are used only when SAP returns no activities for that role.
- The saved `Engineer` and `Dam Internal` roles both include `/user-management`, so a role can have the screen assigned in User Management but still be denied when its SAP activity list is incomplete or different.
- SAP login stores a browser session for non-admin users but does not create the application session required to read `um_roles`. Role loading failures are currently swallowed, leaving the screen with an empty role list.
- `um_roles` allows staff to read roles but only Admin to insert, update or delete them. Reusing the Admin demo login for other roles would bypass that protection and is not an acceptable fix.
- The screen already exposes Create User, Edit User, Delete User, Add Role, Edit Role and Delete Role without separate action-level restrictions. The requested behavior is therefore full management for roles assigned User Management, not a new read-only mode.

## Changes
1. Make assigned role permissions authoritative for screen access. When a selected SAP role has a saved `um_roles` entry, use that role's saved screens, including User Management; use SAP activities when no saved role entry exists. Preserve Admin's existing all-access behavior and keep unrelated screen permissions unchanged.
2. Provide a verified non-admin role-management path. Extend the SAP login service to issue a short-lived, server-signed session proof after successful SAP authentication, and add a protected role-management service that verifies that proof. It may read role definitions for valid SAP users, but may create, update or delete saved roles only when an assigned role has User Management permission. Do not trust browser storage as proof and do not reuse the Admin demo account for non-admin users.
3. Keep the existing Admin storage path and database policies unchanged. Route non-admin role reads and saves through the protected service, including Create, Edit and Delete, while leaving the SAP user/role request payloads, success criteria and no-retry behavior unchanged.
4. Make role-loading failures visible instead of silently presenting an empty role list. Keep all existing management buttons and dialogs available to any role that can open User Management; do not add per-action restrictions or change Admin functionality.

## Technical details
- Update `src/lib/headerContext.ts` and `src/components/layout/HeaderPlantRoleSelector.tsx` for saved-role precedence and session-backed role loading.
- Update `src/lib/sapLogin.ts`, `src/pages/Login.tsx` and session cleanup to carry and clear the signed session proof; the browser must never receive a signing secret.
- Add a server-only signing secret and a focused `supabase/functions/user-management-roles` function. Validate every request, verify signature and expiry, and check User Management permission on the server before every write. No `um_roles` RLS widening is required.
- Adapt `src/lib/savedRoles.ts` so Admin continues through the current database path and authorized non-admin SAP sessions use the protected service. Update `src/pages/UserRoleManagement.tsx` only for explicit role-load error handling.
- Keep `userManagementService.ts` SAP Create/Edit/Delete contracts and all unrelated routes, role guards and demo roles unchanged.

## Verification
- Add focused tests proving Admin access is unchanged, a saved Engineer/Dam Internal role can open User Management, roles without that screen remain denied, and saved permissions take precedence over conflicting SAP activities.
- Test protected role reads and writes: valid assigned roles can Create, Edit and Delete; missing, expired, tampered or unassigned sessions are refused; no write is possible by changing browser storage alone.
- Exercise the screen as Admin and as a permitted non-admin role, checking user and role Create, Edit and Delete with mocked SAP responses, plus failure messages when role loading is refused.
- Run the related User Management, login, sidebar and role-permission tests, review the build result, and check desktop/mobile navigation. Do not perform live SAP writes or deploy to QAS.
