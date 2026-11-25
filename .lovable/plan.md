# Create User – 4-step wizard (matches reference)

Replace the current single Create User form with a dialog wizard exactly like the reference screens. Edit User, list, roles, masters, audit and demo login stay as they are.

## Layout
Dialog titled "Create User" with the reference description text (product name shown as this app's name), close (X) button, and a 4-step stepper: **1 User Information → 2 Application Access → 3 Password Setting → 4 Review**. Completed steps show a check mark; active step is highlighted. Footer: Cancel (left), Back + Next / "Create user" (right). Next is blocked until the current step is valid.

### Step 1 – User Information
- Application User ID (helper: "Also the SAP login user ID.")
- Display Name – read-only, auto-built from First + Last name (helper: "Derived from first and last name.")
- First Name, Last Name
- Contact Email * (helper: "Used for contact only. Does not change how the user signs in.")
- Contact Number

### Step 2 – Application Access
- "SAP plant roles" section with "+ Add role" button
- Each row: Plants N (searchable plant dropdown from the existing SAP plant list) + Role N (dropdown of roles created in Roles & Permissions) + delete icon
- If no roles exist yet, the Role dropdown shows "Create a role first" – no sample roles are added

### Step 3 – Password Setting
- Acting SAP User ID – read-only, copied from Application User ID
- Password (helper: "Exactly 10 characters; used for both application and SAP.")
- Confirm Password
- Note: "Assigning a role does not grant approval authority in SAP. SAP release strategies and codes remain controlled in SAP."

### Step 4 – Review
Read-only summary card: Application User ID, Display Name, Contact Email, Contact Number, Plants, Acting SAP User ID, SAP plant roles (e.g. "3006: admin"). "Create user" submits.

## Validations
- User ID required, letters/numbers, unique among users on screen
- First name required; email required + valid + unique; contact number digits only (7–15)
- At least one plant-role row; every row needs plant and role; no duplicate plant+role pair
- Password exactly 10 characters; confirm must match
- Errors shown under each field; Next disabled with messages on attempt

## Service layer for future API
- New `userManagementService` with `createUser(payload)` that builds the future SAP request body (user ID, names, email, phone, plant-role list, password) and currently returns a clear "SAP API not configured yet" result
- Until the API exists, the user is added to the on-screen list as **Inactive** (matches reference: inactive until SAP confirms), with an audit entry "Local only". Password is never stored in the list.
- When the API is added later, only the service function changes.

## Technical details
- New `src/components/user-management/CreateUserWizard.tsx` (shadcn Dialog), opened from the existing "Create User" button in `UserRoleManagement.tsx`; existing `UserForm` kept for Edit.
- Extend `src/lib/userManagement.ts` with `CreateUserWizardValues`, `PlantRole`, per-step validators, `buildCreateUserPayload`; `UmUser` gains optional `firstName`, `lastName`, `plantRoles` (existing fields still filled: name, plants, roleIds, sapUserId = user ID).
- New `src/lib/userManagementService.ts` (API-ready stub).
- Unit tests for step validators (10-char password, required email, duplicate ID, plant-role rows) and payload builder.
