# Show Functional Location field descriptions

Replace technical SAP keys in the Display Functional Location table header with their field descriptions, while continuing to derive every column and value from the actual live response.

## Verified current state

- The table currently discovers all response columns dynamically and preserves their original response order and values.
- Its headers currently display the raw response keys (`TPLNR`, `EQART`, `START_FROM`, and so on).
- The active Display Functional Locations API configuration already contains field metadata with a SAP parameter and a user-facing field name for all 27 configured fields.
- The uploaded references provide the intended descriptions, including Functional Location, Type of Technical Object, Start-up Date, Maintenance Planning Plant, Description, Maintenance Plant, Asset Location, Plant Section, Work Center, Cost Center, Company Code, Structure Indicator, Functional Location Category, Superior Functional Location, Acquisition Value, Currency Key, construction details, ABC Indicator, Sort Field, Planner Group, Catalog Profile, creation details, Position in Superior Technical Object, Installation Allowed, and Equipment Number.

## Changes

1. **Use API Settings as the label source**
   - Read the active Display Functional Locations configuration together with the live GET response.
   - Match each actual response key to its API Settings field metadata through the SAP parameter, case-insensitively.
   - Use the configured user-facing field name as the table header instead of embedding a separate fixed header list in the table.
   - Align the Display API’s field descriptions with the supplied reference terminology without changing Create or Change API field metadata.

2. **Keep all columns dynamic**
   - Continue deriving columns from the union of keys in the successful live response, preserving first-seen response order.
   - Do not omit fields because a value is empty or because a key appears only in a later row.
   - For an unexpected response key without configured metadata, generate a readable label from the key so the field remains visible rather than being skipped.
   - Continue displaying every value under its corresponding column, including numeric zero and empty values.

3. **Preserve existing behavior and design**
   - Keep the existing table styling, horizontal scrolling, charts, counts, filters, refresh/retry states, and loading/error handling.
   - Keep the Functional Location cell clickable and preserve the complete normalized row used by the Edit screen.
   - Do not change the Display endpoint, Create/Change requests, or unrelated functionality.

4. **Verification**
   - Confirm all 27 current response fields appear in response order with descriptive headers and correct row values.
   - Confirm no raw technical key is shown when matching field metadata exists.
   - Confirm an additional unconfigured API field still appears with a readable generated label.
   - Confirm `ACQUISVAL: 0`, empty values, horizontal scrolling, filtering, and Edit navigation continue to work.

## Technical scope

- Extend the Display Functional Location fetch result to include the active API field mappings used for header labels.
- Add a field-label resolver that prefers API Settings metadata and safely formats unknown response keys.
- Update only the Functional Locations table header to consume those resolved labels.
- Update the saved Display Functional Locations field descriptions to match the supplied references; leave Create and Change configurations unchanged.
- Add focused tests for metadata matching, fallback labels, dynamic columns, and value preservation.
