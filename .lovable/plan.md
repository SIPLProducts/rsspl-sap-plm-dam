# Edit User → SAP integration

## What the user will see
- Clicking **Edit** on a user opens the existing edit form pre-filled with that user's saved details (ID, first/last name, email, contact, plants with roles, status).
- **Save** sends the changes to SAP (POST `/pr/login/login`, same "Create User" API entry in API Settings).
- SAP reply shown in a SweetAlert popup: green with SAP's message (e.g. "User TESTUSER updated successfully") when STATUS=TRUE; red with the reason otherwise. On failure the form stays open with the typed values and nothing changes.
- On success the Users list updates immediately with the new values and returns to the list.
- User ID stays read-only (it identifies the user in SAP).

## Payload (matches the sample)
```text
{ "edit": { user, first_name, last_name,
  plants:[{werks}], roles:[{werks, role}],
  email, contact, password, zconfpswd, status } }
```
- `plants` = unique plants from the plant/role lines; `roles` = each plant + role code.
- `status` = ACTIVE / INACTIVE from the form.
- Password: sent only if the user typed a new one in the edit form; otherwise sent blank (existing validations unchanged).

## Limitation
- There is no SAP "get users" API yet, so the list refresh uses the confirmed saved values rather than re-reading from SAP. When a user-list API is provided, the refresh can switch to it.

## Technical details
- `src/lib/userManagementService.ts`: add `buildEditUserPayload(values, roles)` and `editUser(payload)` reusing the Create User config lookup (active POST to `*/pr/login/login`), proxy transport and `parseCreateUserReply` (STATUS=TRUE required, never retried).
- `src/pages/UserRoleManagement.tsx`: make `save` async, call `editUser`, Swal on result, audit entry, update `users` only on success.
- Edit form: ensure plant/role lines and contact are loaded via `toForm(editing)`.
- Tests: payload shape from the sample, plants deduped, success/failure parsing.
