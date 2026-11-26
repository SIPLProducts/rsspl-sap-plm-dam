# Delete User via SAP

Connect the existing Delete action in User Management to your "Delete User" SAP setting (POST /pr/login/login).

## What the user will see
- Users table -> actions menu -> Delete opens the existing in-app confirmation ("Delete <User ID>?") with updated wording.
- On Yes: the app sends `{ "DELETE": { "USER": "<User ID>" } }` to SAP.
- SAP replies STATUS=TRUE -> SweetAlert success with SAP's message (e.g. "User 123 deleted successfully"), then the user list reloads from SAP.
- Any other reply, or no Delete setting / SAP unreachable -> SweetAlert error with SAP's message; the user stays in the list. Failed deletes are never resent.
- Delete button disabled while the request runs, to prevent double sends.

## Technical details
- `src/lib/userManagementService.ts`: add `buildDeleteUserPayload(userId)` and `deleteUser(userId)` reusing the same active POST /pr/login/login config and `callSapViaProxy` (CSRF handled there), and the existing `STATUS=TRUE` reply parser with a delete-specific fallback message.
- `src/pages/UserRoleManagement.tsx`: `del` awaits `deleteUser`, shows Swal result, logs audit entry and calls the existing SAP refresh on success; no local removal on failure.
- Tests: payload shape `{DELETE:{USER:"123"}}`; TRUE reply = success; FALSE reply = failure.
- AGENTS.md: extend the Create User rule to state Delete uses the same address with a `DELETE` body and succeeds only on STATUS=TRUE.
- Create/Edit/Display, validations and other UI stay unchanged.
