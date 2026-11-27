# Plant-wise Role Selection (Create User and Edit User)

## What changes on screen
- **Plant**: one multi-select dropdown with search, using the SAP plant list already connected (e.g. "3210 – ...", "3703 – ..."). Message "Please select at least one plant" when empty.
- **Role**: one multi-select dropdown with search that lists every combination of each selected plant and each available role, shown as "3210 - ADMIN", "3703 - USER", plus a "Select all (N)" option, as in the reference.
  - Before any plant is chosen it shows "Select plants first" and "Select plants to load roles."
  - Removing a plant also removes that plant's chosen roles.
- The same two dropdowns replace the current plant/role rows in Create User and the separate Plants/Roles boxes in Edit User. All other fields, steps, validations and buttons stay as they are.
- Validation: at least one plant, and every selected plant needs at least one role.

## What SAP receives (unchanged shape)
```text
"plants": [ { "werks": "3210" }, { "werks": "3703" } ],
"roles":  [ { "werks": "3210", "role": "ADMIN" }, { "werks": "3703", "role": "USER" } ]
```
- Create sends this inside `create`, Edit inside `edit`, exactly as today.
- Edit User opens with the user's existing plant–role pairs from SAP's user list already ticked.

## Technical details
- New shared `PlantRolePicker` component in `src/components/user-management/` (plant MultiPick + combined plant-role checkbox list with search/Select all), driven by a `plantRoles: {plant, roleId}[]` value.
- `CreateUserWizard.tsx`: replace repeatable rows with the picker; `buildCreateUserPayload` unchanged.
- `UserForm.tsx` + edit payload builder in `src/lib/userManagement.ts`: use plant-role pairs (prefilled from grouped `ZWERKS`/`ZROLE`) so `roles[]` carries the real plant per role instead of applying all roles to all plants.
- Update validation helpers and existing tests (`createUserWizard`, `editUserPayload`), add a test asserting the two-plant/two-role payload above.
