# GL Account in the Component N Category popup

## Scope
Replace **Cost Element** with **GL Account** in the Component External Processing (N Category) popup shown in the screenshot, for Create and Change Work Order only. Leave Display, Operation External Processing, Services, and other fields/screens unchanged.

## Changes
1. Rename the visible field label and its accessible name to **GL Account** for this popup only, keeping its current position, size, and editing behavior.
2. Retain the existing Component account mapping: the popup draft uses `SAKTO`, and Component writes map it to `GL_ACCOUNT`. Existing reads already prefer `GL_ACCOUNT` and accept `SAKTO` / `COST_ELEMENT` as compatible response aliases.
3. Preserve the request structure and existing validation, confirmation, fetch, and save behavior. Do not introduce another account field or add payload keys.

## Verification
- Check that an existing SAP `GL_ACCOUNT` value appears in the renamed field.
- Test editing and explicitly clearing the value, confirming that Component Create and Change payloads retain the existing `GL_ACCOUNT` mapping and structure.
- Verify the label is restricted to Create/Change Component popups; Display and Operation/Services labels remain unchanged.
- Check the popup visually in Create and Change and review the latest build checks.

## Technical details
The popup is shared through `OperationExternalDialog`. Restrict the label/accessibility change to its editable Component mode (`hideServices` and not `readOnly`). Preserve `COMPONENT_PURCHASING_FIELDS`, draft keys, and the separate Operation/Services mappings.
