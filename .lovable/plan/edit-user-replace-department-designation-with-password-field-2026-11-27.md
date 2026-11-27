# Edit User: replace Department/Designation with Password fields

## What changes
- In the Edit User screen, the "Organisation" box (Department, Designation) is removed.
- In its place, a "Password" box shows **Password** and **Confirm Password** (masked, with a show/hide eye).
- When you open a user for editing, both boxes are filled with the password SAP returns for that user in the Display Users reply (ZPASSWORD / ZCONFPSWD).
- On Save Changes, the values in the boxes are sent to SAP in the Edit User request as `password` and `zconfpswd`, exactly as the request sample shows. If you change the password, the new one is sent; if you leave it, the current SAP password is sent unchanged.
- Validation: both are required and must match; the existing password rules apply only when the password was changed.
- Create User wizard, list, Delete, Roles and all other screens stay as they are.

## Security note
The SAP password is read only when the Edit screen opens, kept only inside that open form, never shown in the user list, never saved in the browser or database, and cleared when you leave the screen.

## Technical details
- `userManagementService.ts`: keep ZPASSWORD/ZCONFPSWD from Display rows in a separate in-memory lookup keyed by ZUSER (not on `UmUser`), exposed via a getter used only when opening Edit.
- `UserRoleManagement.tsx` `toForm`: prefill password/confirmPassword from that lookup; drop departments/designations props.
- `UserForm.tsx`: remove Organisation card; show password fields in edit mode too; `validateUserForm` edit-mode password checks (required + match; strength only if changed).
- `buildEditUserPayload` already maps password/zconfpswd — unchanged.
- Update AGENTS.md rule "SAP passwords are never kept" to: kept only for the open Edit form. Add tests for prefill and payload.
