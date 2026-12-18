# Compact Item Sort Number

## Change
- Reduce the Item Sort Number input to **4rem (64px)**, matching the compact Cause Sort No, Task Sort No, and Act Sort No fields.
- Apply consistently in Notification Causes, Tasks, and Activities across Create, Change, and Display using their shared rendering.
- Preserve the current height, value, placeholder, text alignment, editable/read-only behavior, numeric restrictions, and all existing event handling.
- Leave the separate Item column in Object Parts/Damage Parts and all other fields unchanged.

## Technical scope
The shared Item Sort Number input currently uses `min-w-32`. Replace only its width styling with a narrowly scoped class enforcing the compact width so table sizing cannot stretch the input. Do not modify SAP response/request bindings, row state, payload builders, validation, selection, or integrations.

## Verification
- Check desktop and mobile widths and alignment in Causes, Tasks, and Activities across all three modes.
- Verify existing values and read-only behavior remain unchanged, and editable Item Sort Number fields still accept the same numeric entries.
- Run relevant Notification tests and controlled Create/Change request checks to confirm payload values and mappings are unchanged.
- Check the latest build result and report unrelated existing test failures separately.

## Deployment
No publishing or deployment to QAS or Production is included.
