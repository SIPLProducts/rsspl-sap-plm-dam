# Send the role name to SAP exactly as typed

## What changes
- When you create a role named "Scm Head", SAP receives `"ROLE": "Scm Head"`, not `"SCM_HEAD"`.
- The role's code is the name you typed. Spaces at the start and end are trimmed. Capital letters and spaces stay as you typed them.
- Edit Role sends the role's saved code unchanged, again with no switch to capitals.
- Duplicate checks stay as they are. Two roles can't share a name, even if only the capital letters differ.
- Nothing else changes: the description, the screen list (ACTIVITY), the success checks, the pop-up messages and the table.

## Technical details
- `src/lib/userManagementRoles.ts`: for new roles, set the code to `values.name.trim()` in `makeRole` and `validateRole`. Remove the `.toUpperCase()` calls and the letters/numbers/underscore-only check. Check for duplicate codes without regard to capital letters.
- `src/lib/userManagementService.ts`: `buildCreateRolePayload` and `buildEditRolePayload` send `ROLE: code.trim()` with no uppercasing.
- Update or add tests: "Scm Head" produces `ROLE: "Scm Head"` in both the Create and Edit payloads.
- Roles saved before this fix (for example SCM_HEAD) keep their current code.
