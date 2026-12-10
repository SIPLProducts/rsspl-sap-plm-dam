# Measuring Documents table: match reference column order

Today the "Measuring Point" column shows the position name with the point number in brackets (e.g. "RUNNING HOURS (5)"). The reference splits these into two columns.

## New column order
1. (select tick)
2. Measuring Document
3. Measuring Point — point number only (e.g. 5)
4. Mea. Point Description
5. Measuring position — position name (e.g. RUNNING HOURS)
6. Equipment
7. Date
8. Time
9. Reading
10. Difference
11. Annual Estimate
12. Created By
13. Created On
14. Cancelled

## Unchanged
Data source, field values, search, filters, selection, Create/Display/Reverse buttons and SAP requests.

## Technical details
- `src/pages/MeasuringDocuments.tsx`: update header list; Measuring Point cell shows `md.point`, new Measuring position cell after description shows `md.position`; empty-state `colSpan` 13 -> 14.
