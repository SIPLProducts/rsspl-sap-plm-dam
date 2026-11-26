# Connect Create User to SAP

## What changes for the user
- Saving the Create User window sends the user to SAP (`POST /pr/login/login?sap-client=300`, the "Create User" entry already in API Settings).
- SAP's reply is shown in a SweetAlert popup: green success with SAP's MESSAGE (e.g. "User 123 created successfully") when STATUS=TRUE, red error with SAP's message otherwise (or the connection error).
- On success the user is added to the Users list as Active. On failure the window stays open with the entered values so the user can correct and retry; nothing is added.
- While sending, Save is disabled to prevent duplicate users. Failed requests are never resent automatically.
- If the Create User API is missing/inactive in API Settings, a SweetAlert error says so (no fake success).
- Existing form layout, steps and validations stay as they are.

## Field mapping (body wrapped in `create`)
```text
User ID          -> user
First name       -> first_name
Last name        -> last_name
Plant lines      -> plants[{werks}]   (unique plants)
Plant + Role     -> roles[{werks, role}] (role name)
Email            -> email
Contact number   -> contact (blank allowed)
Password         -> password
Confirm password -> zconfpswd
Active status    -> status ("ACTIVE"/"INACTIVE")
```

## Technical details
- `src/lib/userManagement.ts`: replace `buildCreateUserPayload` output with the `create` shape above.
- `src/lib/userManagementService.ts`: find the active POST config whose address ends with `/pr/login/login`, send via `callSapViaProxy` (CSRF handled, body sent as-is with `bodyRootKey: ''`), parse STATUS/MESSAGE/NUMBER (object or first array row); success only when STATUS=TRUE.
- `src/pages/UserRoleManagement.tsx` / `CreateUserWizard.tsx`: await result, Swal success/error, keep wizard open on failure, submitting guard.
- Tests for payload mapping and STATUS parsing; AGENTS.md rule for identifying the API by address.

Note: current password rule requires exactly 10 characters, while your sample uses a 9-character password — the rule is kept unchanged unless you ask.
