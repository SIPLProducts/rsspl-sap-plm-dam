# Remove Process Group from Work Order Additional Data

The screenshot highlights **Process Group** under **Additional Data → Organization** on Change Maintenance Order. The shared Work Order layout renders this field using `PROCESS_GROUP`.

## Change
- Hide the Process Group label and input in the shared Create, Change and Display Work Order screens.
- Close the removed row's space while preserving the surrounding Organization layout and fields.
- Prevent configured Process Group fields from reappearing in additional-field sections.
- Retain all underlying values, loaded SAP data, validations and request mappings. Do not modify API configurations or request builders.

## Technical approach
Use presentation-only filtering in the Organization row renderer and configured-field renderer. Keep the existing slot metadata so configured-field placement and SAP handling remain unchanged.

## Verification
- Run focused Organization layout, response-description and Work Order request-mapping tests.
- Check the Change Maintenance Order screen with controlled SAP-shaped records: Process Group is absent, neighboring Organization fields remain populated and Save remains available.
- Confirm the latest build checks pass.
