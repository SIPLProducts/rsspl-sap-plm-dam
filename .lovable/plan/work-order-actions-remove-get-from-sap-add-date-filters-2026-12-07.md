# Work Order Actions: remove "Get from SAP", add date filters

## Changes
- Remove the "Load from SAP" box: the work order number field, the "Get from SAP" button and the single-order SAP lookup it triggered on this screen. The Search box and Reset button take the full row width.
- Add "From date" and "To date" pickers to the filter bar. They filter the already-loaded list by each order's Created Date (inclusive). Either one can be used alone.
- Reset also clears both dates; the Reset button appears when a date is set.
- Charts and the table follow the filtered list, like the other filters.

Unchanged: Refresh, the full list loading from SAP, all other filters, the selected order toolbar and all actions. The lookup used by the Create/Change Work Order screens stays as it is.

## Technical details
- `src/pages/WorkOrders.tsx`: delete `sapOrderNumber` state, `fetchSingleWorkOrder` and its JSX; remove now-unused imports (`fetchWorkOrderLookupData`, possibly `toast`).
- Add `dateFrom`/`dateTo` (YYYY-MM-DD) using `<Input type="date">` consistent with the existing filter styling. Parse `CreatedDate` (SAP `YYYYMMDD`, `YYYY-MM-DD`, or `DD.MM.YYYY`) into a comparable `YYYYMMDD`; rows without a parsable date are excluded only while a date filter is active.
- Small pure helper `matchesCreatedDateRange` with a unit test (inside range, boundary dates, outside range, blank date).
