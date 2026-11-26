# Fix the Role popup OK button and list refresh

## Cause
The "Add New Role" / "Edit Role" popup stays open while the SweetAlert message shows. That popup blocks clicks on everything outside it, so OK on the message doesn't respond. The role is only added to the list after OK is clicked, so the list never updates.

## Fix
- **Success:** the role is added (or updated) in the Roles list straight away, the role popup closes, and then the success message shows. OK closes it normally, and the list already shows the new data.
- **Failure:** the error message shows inside the role popup so OK works, and the popup stays open with your entries.
- The same fix applies to both Create and Edit Role.

## Unchanged
- The SAP requests and replies, the SUCCESS/TRUE check, never resending, validations, and the Users screens.

## Technical details
- `RoleDialog.tsx`: on success call `onSave` + `onClose` before `Swal.fire`. On failure, call `Swal.fire` with `target` set to the dialog content element, so the alert sits inside the Radix focus trap.
