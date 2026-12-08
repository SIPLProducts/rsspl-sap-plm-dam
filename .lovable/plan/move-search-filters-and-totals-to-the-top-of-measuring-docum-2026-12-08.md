# Move search, filters and totals to the top of Measuring Documents

## What changes
On the Measuring Documents screen, the block shown in the screenshot moves to the top of the page, directly under the page title:
1. Search box ("Search by doc ID or description...") with the All Units / All Equipment / All Points dropdowns
2. The Total and per-unit (e.g. HR) count cards

The SAP filter section (Point, Equipment, Date range, etc. with Clear/Search buttons) moves below them; the documents table stays at the bottom.

## Not changed
No change to API calls, filters, counts, table data, validations or any other screen. Layout order only.

## Technical details
In `src/pages/MeasuringDocuments.tsx`, reorder the JSX blocks inside the `space-y-6` wrapper: local filter card (lines ~98-136) and summary grid (~138-154) placed before the SAP filter card (~80-96). No logic edits.
