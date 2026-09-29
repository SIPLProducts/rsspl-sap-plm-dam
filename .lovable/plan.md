# Show only live Work Order API data

## Scope
- Remove the Work Orders screen’s dependency on the five built-in sample work orders.
- Stop merging browser-saved work orders into the Display API result, so the list contains only records returned by the integrated SAP API.
- Keep the current page layout, dynamic API-driven columns, filters, summary counts, charts, row navigation, refresh action, and Create Work Order access unchanged.

## Empty and error states
- When SAP returns an empty list, show the existing empty-table experience with zero counts and empty charts instead of sample data.
- When the API fails, keep the existing error message and retry action, but do not substitute static or locally cached rows.

## Verification
- Add or update focused tests to confirm API rows remain dynamic and no fallback records appear.
- Verify in the browser that all visible rows, filter options, counts, and chart totals come exclusively from the API response.
- Confirm loading, empty-response, API-error, refresh, filtering, and row-opening behavior still work.

## Technical details
- Simplify the Work Orders data source to the normalized response from `fetchWorkOrderDisplayData()`.
- Retain complete raw SAP rows and configuration-plus-response column discovery, so new response keys continue appearing automatically without hardcoded columns.
