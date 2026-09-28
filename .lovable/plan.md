# Dynamic Notification Display Fields

## Goal
Show every field returned by the active Notification Display API in the existing notification table, without changing the current page layout, filters, charts, pagination, row actions, or edit flow.

## Confirmed current state
- The active **Get Notifications** configuration contains 29 mapped fields, including nested notification values and the Items, Causes, Tasks, and Activities collections.
- The Notification table currently renders only 11 fixed data columns plus Action, which is why mapped response data such as planner group, work center, maintenance plant, times, malfunction dates, downtime, created-by, and nested collections is absent.
- The response normalizer reads many of these fields for application behavior, but the table does not generate columns from the API configuration or preserve arbitrary extra response keys for display.

## Implementation
1. **Preserve the complete API response per notification**
   - Retain every top-level and nested field from each live response row alongside the normalized values already used by filters, charts, navigation, and editing.
   - Keep case-insensitive field lookup and support both the current nested response and the earlier flat SAP response.
   - During duplicate notification merging, preserve all scalar values and combine nested collection data instead of dropping it.

2. **Build columns dynamically**
   - Generate table columns from the active API configuration in its saved order and resolve dot paths such as `notification.qmart`.
   - Discover and append fields present in the live response but absent from configuration, so newly returned API fields are not silently skipped.
   - Use configured field names as headings when available; otherwise derive readable headings from the returned key names.
   - Keep Notification Number, Status, and Priority using their existing link/badge presentation, and keep Action fixed at the end.

3. **Render all value types safely**
   - Display strings, numbers, booleans, dates, and times without inventing fallback data.
   - Show empty/null values with the table’s existing empty-value convention.
   - Render objects and arrays, including Items, Causes, Tasks, and Activities, in a compact readable cell representation without losing returned values.
   - Retain horizontal scrolling and the existing visual styling so the wider dynamic table remains usable.

4. **Preserve existing behavior**
   - Leave search, filters, charts, pagination, refresh/retry, new-row highlighting, role restrictions, row navigation, and edit controls unchanged.
   - Continue using normalized values internally for those behaviors while using the preserved response data for dynamic display.

## Verification
- Add focused tests proving configured nested fields, unexpected response fields, empty values, and nested arrays/objects all appear without hardcoded column lists.
- Verify the previous flat SAP response remains supported and duplicate rows retain collection data.
- Exercise the Notification screen with a representative complete response and confirm every returned field has a heading and matching row value while filters, pagination, and Edit still work.
- Confirm the project preview completes without errors.
