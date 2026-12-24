# Remove Previous Call from Work Order Planning

The highlighted field is **Previous Call** in **Planning → Generating Maintenance Plan** on Change Maintenance Order. The shared Work Order layout currently defines it with the `PREV_CALL` alias.

## Changes
- Hide the Previous Call label and input in the shared Work Order Planning layout so Create, Change and Display stay consistent.
- Keep its underlying configured values, loaded SAP data, validations and request mappings unchanged.
- Preserve MaintenancePlan, Call Number, Order Reference, MaintItem, Completion Date and the Task Lists block.
- Ensure a configured Previous Call field cannot reappear in an additional-fields section.

## Technical approach
Apply presentation-only filtering in the Work Order rendering path. Retain the field's slot metadata for configured-field placement tracking; do not modify API configurations, request builders or loaded records.

## Verification
- Update the existing Work Order Planning screen tests for the hidden field, including configured `PREV_CALL` data.
- Run focused Planning and relevant request-mapping regression tests.
- Check the Change Maintenance Order Planning tab in the browser: Previous Call is absent and neighboring fields remain correctly populated.
- Check the latest build results before completing the change.
