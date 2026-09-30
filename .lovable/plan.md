# Fix Functional Location Equipment Display

## Goal
Make each Functional Location’s live Equipment table visible with its matching location, styled like the supplied SAP reference, while keeping the existing APIs and behavior unchanged.

## Confirmed current state
- The configured Functional Location GET API is returning nested `EQUIPMENT` arrays, and the app is successfully normalizing those records.
- The current page renders all Equipment sections only after the complete 71-row Functional Location table. In the live preview, 17 Equipment sections exist far below the corresponding location rows, which makes the table appear missing during normal use.
- The main location table already limits its columns to the active Create API payload and reads values from the live GET response.

## Changes
1. **Associate Equipment with its Functional Location**
   - Render each location’s Equipment grid immediately with its matching Functional Location row instead of collecting all Equipment sections at the bottom of the page.
   - Keep locations with no returned equipment clean, without placeholder or invented rows.

2. **Preserve the required Functional Location fields**
   - Continue deriving the main table’s complete field list and order from the active Create API payload.
   - Continue matching those fields case-insensitively to live GET response values.
   - Exclude GET-only fields that are not present in the active Create payload.

3. **Match the SAP Equipment presentation**
   - Keep the compact SAP-style header, row alignment, borders, and checkbox treatment shown in the reference.
   - Derive the Equipment column contract from the configured GET response shape and populate every cell from each live nested response array.
   - Show the supplied API fields `POS`, `EQUIPMENT`, `HEQUI`, `DESCRIPTION`, and `EQMT_TYPE` in response order, with SAP-style labels sourced from API Settings when configured and readable response-key labels otherwise.
   - Exclude unrelated location fields and any fields outside the configured nested Equipment response contract; never add sample or fixed row values.

4. **Regression and visual verification**
   - Add coverage proving each Equipment array remains attached to the correct Functional Location, all five configured Equipment fields render from live values, and empty arrays do not create tables.
   - Verify the live Functional Location page at desktop and mobile widths, including a location with equipment, horizontal scrolling, location navigation, filters, and refresh.
   - Run the relevant tests and confirm the preview remains healthy.

## Scope protection
No endpoint, payload, middleware, backend, API Settings, Create/Change flow, F4 selector, or unrelated screen changes. Existing charts, filters, links, refresh behavior, and the SAP data source remain unchanged.
