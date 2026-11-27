# Plant F4 from SAP in Create User and Edit User

## What changes
- Create User (plant row dropdowns) and Edit User (Plants picker) will list plants fetched from SAP instead of the fixed built-in list, shown as "code – name" (e.g. "3000 – HO-Re Sustainability Limited") and searchable.
- Plants load when the screen opens; a SweetAlert shows SAP's error if the fetch fails. If no plant API is set up in API Settings, the built-in list stays as a fallback so nothing breaks.
- The chosen plant code (WERKS) goes into the Create and Edit requests exactly where it goes today (`plants[].werks`, `roles[].werks`). Payload shape, validations and other fields stay as they are.
- Plants a user already has that SAP doesn't list are kept and shown, so editing never silently drops them.

## Setup needed
- In API Settings, an active GET entry for `/pr/pr_attachments/approval?sap-client=300` (any name).

## Technical details
- `userManagementService.fetchPlants()`: picks the active GET config whose address ends in `/pr/pr_attachments/approval`, calls it via `callSapViaProxy`, and parses the rows into `{code: WERKS, name: NAME1}` (trimmed, de-duplicated, blank codes skipped).
- A small `useSapPlants` hook shared by `CreateUserWizard.tsx` and `UserForm.tsx` replaces their `SAP_PLANTS` use; other screens keep `SAP_PLANTS`.
- Tests for the parser using the supplied sample; record the identification rule in `src/lib/AGENTS.md`.
