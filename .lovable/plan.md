# Remove Damage Code Text from the Damage tab

## Scope
Remove the **Damage Code Text** column and input from Notification **Items → Damage Parts** in Create, Change, and Display. The supplied screenshot matches this shared table in `CreateNotification`.

## Changes
1. Remove the Damage Code Text table heading and its input cell entirely, rather than hiding them with styling.
2. Adjust the empty Damage Parts row from six columns to five so it stays aligned with the remaining table.
3. Keep Item, Damage Grp, Damage Code, Item Text, Add Item, and Remove item unchanged. Do not alter Object Parts or other tabs.
4. Retain the internal Damage Code Text data and SAP mappings, including loaded values and F4-selected description values. Leave request builders, validations, templates, API selection, and integrations unchanged.

## Verification
- Check Create, Change, and read-only Display in the running app with controlled responses: the Damage Code Text heading and input are absent, while the remaining columns and Item Text still appear.
- Verify empty and populated Damage Parts tables, item addition/removal, and Damage group/code selection.
- Run the existing Notification Damage F4 and item/payload regression tests to confirm internal description values and Item Text mappings remain intact.
- Review the latest build result. Do not issue live SAP writes or change database/API settings.

## Technical details
The UI change is limited to the shared Damage Parts table in `src/pages/CreateNotification.tsx`: remove one heading, one cell, and adjust the empty-row column span. No new transport, schema, or field mapping is needed.