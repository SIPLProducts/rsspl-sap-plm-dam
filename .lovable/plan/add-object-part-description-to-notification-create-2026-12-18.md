# Add Object Part Description to Notification Create

## Scope
Add Object Part Description immediately beside Object Part Code in the Create screen’s Items → Object Parts table. Keep Item Text as a separate existing field, and leave Change/Display, Damage Parts, API integrations, validations and other functionality unchanged.

## Confirmed existing behavior
- Object Part selection already stores the API description in the configured `codeTextField`, normally `ITEM_CODE_TEXT`.
- The existing selection helper honors API target-field metadata and case-insensitive row keys, and clears the description when its group changes.
- Create payload handling already supports `ITEMS.ITEM_CODE_TEXT`; no new API mapping or request key is needed.

## Changes
1. Add a Create-only Object Part Description table header and matching input immediately after Object Part Code.
2. Bind its value and edits to the existing row key resolved from `f4Targets('OBJECT_PART').codeTextField` with `matchingRowKey`, following the existing Damage Code Text pattern. Start blank unless the API or user supplies a value; code selection continues to populate the description through the existing helper.
3. Match the adjacent inputs’ height, typography and spacing, with adequate column width and the existing sideways table scrolling. Adjust the empty-row column span only for this additional Create column.
4. Do not alter Item Text auto-fill, lookup behavior, request builders, configured templates, validation rules, database structures or other components. Send the description only through the existing configured Items contract; do not inject unsupported keys.

## Checks
- Add focused regression coverage for description population, editing, group-change clearing and preservation in the configured Create payload, including API-supplied target fields.
- Run the relevant Object Part and Notification Create tests with at most two workers, and read the current build check.
- Check the running Create screen for field placement, alignment, live/mock API population and manual editing; verify Change/Display and Damage Parts have no new column. Capture writes using mocked SAP responses rather than creating a real notification.
- Review the exact diff for unrelated changes before reporting completion. Publishing or self-hosted deployment is not part of this change.
