# Swap Plant and Role in Edit User

In the Edit User form's **Access** section, show **Plants** first and **Roles** second.

## Change
- In `src/components/user-management/UserForm.tsx`, move the Plants block (label, picker, error message) above the Roles block inside the Access card.
- Nothing else changes: same fields, validations, values sent to SAP and save behavior.
