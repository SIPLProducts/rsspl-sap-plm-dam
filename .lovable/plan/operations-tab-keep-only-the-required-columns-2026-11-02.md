# Operations tab: keep only the required columns

## What changes
The Operations table on Create, Edit and Display shows only these columns, in this order, with these names:

1. Operation No. (VORNR) *
2. Work Center (ARBPL) *
3. Plant (WERKS) *
4. Control Key (STEUS) *
5. Operation Description (LTXA1) *
6. Actual Work (ARBEI)
7. Work Unit (ARBEH)
8. No. of Capacities (ANZMA)
9. Duration (DAUNO)
10. Duration Unit (DAUNE)
11. Calculation Key

Removed from the screen: Sub-operation, the separate "Actual work" (ISMNW) column, Activity type, and any extra fields appended at the end. Their values are still sent to SAP as before.

The asterisk is only a label marker; no new required-field blocking is added.

## What stays the same
- Saving, SAP payloads, free-text Work Unit / Duration Unit behavior and lookups are unchanged.

## Technical details
- `src/components/work-orders/workOrderOperationColumns.ts`: rewrite `OPERATION_COLUMNS` to the list above (No. of Capacities aliases `ANZZL`, `ANZMA`, `NUMBER_OF_CAPACITIES`); stop appending unmatched configured fields to visible columns.
- `src/test/workOrderOperationColumns.test.ts`: update expected order.
