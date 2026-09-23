# Display every Functional Location API field

Use the live Display Functional Location response to build the table columns and values, while keeping the current page design, filters, charts, refresh behavior, and Create/Edit flows unchanged.

## Verified current state

- The live GET response is normalized into the application’s Functional Location records, including all 27 supplied SAP fields.
- The table itself is still fixed to 11 manually selected columns: Location ID, Description, Type, Category, Plant, Parent, Cost Centre, Latitude, Longitude, Altitude, and Map.
- Because the table does not render the remaining normalized fields, values such as start date, planning plant, company code, structure indicator, acquisition value, construction details, ABC indicator, planner group, catalog profile, creation details, installation flag, and installed equipment are not visible.
- Latitude, Longitude, Altitude, and Map are not part of the supplied Display Functional Location response.

## Changes

1. **Preserve the actual response fields**
   - Keep each raw SAP response row alongside its normalized Functional Location record.
   - Derive the available table columns from the keys returned by the current successful API response, preserving their response order.
   - Do not invent columns, omit returned keys, or rely on the sample response to decide which columns appear.
   - Format values safely for display, including numeric zero, empty strings, booleans, and other primitive values.

2. **Render a response-driven table**
   - Replace the fixed table header and fixed row cells with columns generated from the actual response keys.
   - Display every returned value under its matching SAP field name, such as `TPLNR`, `EQART`, `START_FROM`, through `EQUIPMENT`.
   - Keep `TPLNR` clickable so selecting a Functional Location continues to open its existing Edit screen with the complete normalized row.
   - Keep the current table styling and add horizontal scrolling within the table area so all columns remain accessible without changing the surrounding page layout.
   - Update loading and empty rows to span the actual number of displayed columns.

3. **Preserve existing behavior**
   - Continue using normalized values for search, filters, counts, charts, and Edit-field population.
   - Preserve refresh, retry, loading, empty, malformed-response, network-error, Create, and Change behavior.
   - Do not change API Settings or the Create/Change Functional Location request contracts.

4. **Verification**
   - Test with the supplied 27-field response and confirm all 27 columns appear in response order with values in the correct rows.
   - Confirm `ACQUISVAL: 0` is shown as `0`, empty values remain visibly empty, and no response field is skipped.
   - Confirm the Location ID link still opens the correct Edit screen and its fields remain populated.
   - Confirm filters, charts, refresh, loading/error states, and existing Create/Change flows remain unchanged.

## Technical scope

- Update the Display Functional Location parser/result shape to retain raw response fields together with normalized records.
- Update only the Functional Locations table rendering to consume the response-derived columns.
- Add focused tests for dynamic key discovery, value preservation, and normalized edit data.
