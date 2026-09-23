# Fix Create Work Center “Generate from Fields”

Make the Request tab derive every field mapping from the actual JSON payload currently loaded in the Body Template, including fields inside nested objects and arrays, without hardcoding Work Center keys or changing other API behavior.

## Verified current state

- The saved `Create WorkCenter` configuration has an empty field-mapping list while its Body Template contains header fields plus an `items` array with nested item fields.
- The current button only reconciles payload keys for Create Functional Location. For every other API, including Create Work Center, it uses the existing field list unchanged; therefore an empty Work Center list remains empty.
- The shared reconciliation helper currently reads only top-level object keys and does not expand fields inside `items[]`.
- The Work Center create request already builds and sends its nested SAP payload independently; this fix can remain limited to API Settings field generation.

## Changes

1. **Generate mappings from the loaded payload dynamically**
   - Extend the shared payload-to-fields logic to walk valid JSON recursively.
   - Generate one mapping for every leaf key in payload order.
   - Represent nested array fields with a stable path such as `items[].ktext`, while retaining exact key casing such as `PLANR` or `KAPTER`.
   - Infer field types from actual payload values where possible, using the existing supported field types and safe defaults.

2. **Apply the behavior to Create Work Center**
   - When `Generate from fields` is clicked, parse the current Body Template and populate the mapping table from that payload.
   - Preserve existing mapping labels, required flags, types, and IDs when a matching path already exists.
   - Keep unknown and newly uploaded payload keys dynamic; do not introduce a fixed Work Center key list.
   - Preserve the original nested payload structure and entered values after generation.

3. **Protect existing flows**
   - Retain the current Create Functional Location behavior.
   - Do not alter Work Center create/display/change request handling, API endpoints, saved credentials, or unrelated API configurations.
   - Show the existing invalid-JSON feedback rather than changing fields when the Body Template cannot be parsed.

4. **Verification**
   - Test a Work Center payload containing top-level fields and `items[]`, confirming all leaf keys are generated in source order and casing.
   - Test preservation of payload values and nested array structure after generation.
   - Test existing mappings are merged without duplicates and unknown keys are included.
   - Verify the Request tab with the saved Create WorkCenter payload and confirm the Create Functional Location generation flow remains unchanged.

## Technical scope

- Update the shared field reconciliation/template helpers in `src/lib/sapConfig.ts`.
- Update only the `Generate from fields` handling in `src/pages/SapIntegration.tsx` as needed.
- Add focused regression coverage in `src/test/sapConfigFields.test.ts`.
- No database schema or API contract changes are required.
