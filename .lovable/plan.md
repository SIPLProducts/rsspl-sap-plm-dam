# Simplify SAP Request editor

## Changes
- Remove the visible field-mapping section, including **Add Field**, the mapping table, and **Generate from fields**.
- Remove the visible **Payload root key** control so the Request tab contains only the **Body template (JSON)** editor, **Format**, and **Save request**.
- Keep existing saved field mappings and root-key values untouched in stored API configurations to avoid changing current SAP request behavior.
- Continue validating the JSON before saving and use the existing save flow.

## Verification
- Confirm the Request tab shows only the Body Template editor and save controls.
- Confirm valid JSON saves successfully and invalid JSON remains blocked.
- Run the relevant tests and check the preview build status.

## Technical details
- Limit the UI change to the SAP API Settings Request tab.
- Remove now-unused field-generation handlers/imports only when they are no longer referenced elsewhere in the same screen.
- Do not change API execution, payload normalization, middleware, or other screens.
