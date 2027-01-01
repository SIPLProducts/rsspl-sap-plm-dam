# OpAct Increment default

## Change
Set the initial default for Control → Parameters → Op./act. incrmt to the exact string `0010` in Create and Change Work Order when the field has no existing value.

## Preserve existing behavior
- Keep any nonblank configured or fetched SAP value rather than overwriting it.
- Apply the default only during initial form/settings/detail hydration, not repeatedly while rendering. User edits and intentional clears must survive tab switches and subsequent settings hydration.
- Keep the field editable with its current size, position, label and validations.
- Leave Display Work Order unchanged: show its actual SAP value, including a blank, rather than inventing a saved value.
- Retain the existing OP_INCR/AUFKT field binding and configured request mapping. Where mapped, the same initialized value must flow through the current Save path; do not add new request keys or modify payload shapes. A screen-only fallback must remain screen-only.
- Preserve leading zeros: initialize as `0010`, not numeric `10`.

## Implementation
1. Add a field-specific initialization rule using the existing configured-value and draft paths for Op./act. incrmt.
2. Apply it after the appropriate initial Create configuration or Change detail has loaded, preserving existing values and user-touched state.
3. Keep all other Control fields, API settings, request builders and screens unchanged unless a narrowly scoped correction is needed to retain this field's existing mapping.

## Verification
- Test blank, absent and null initial values defaulting to `0010` in Create and Change.
- Test nonblank SAP/configured values staying unchanged, user changes and explicit clears, tab switching and late hydration.
- Verify mapped Save payloads retain the exact string through existing Create and Change shapes, with no added fields for an unmapped control.
- Confirm Display still shows only its fetched value and surrounding Control fields/layout remain unchanged.
- Check the running preview in light and Glass themes at desktop and narrow widths, using controlled requests rather than live SAP writes.
- Run focused tests and confirm clean compilation before completion.
