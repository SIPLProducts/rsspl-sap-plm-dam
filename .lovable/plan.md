# Components tab: remove Reservation no. and PR NO

## What changes
- Remove the last two columns, "Reservation no." and "PR NO", from the Components table on Create, Edit and Display.
- The table will end at OpAc (followed by the delete button).

## What stays the same
- All other columns, saving, SAP payloads and lookups are unchanged.

## Technical details
- `src/components/work-orders/workOrderComponentColumns.ts`: delete the two read-only entries from `COMPONENT_COLUMNS`.
- `src/test/workOrderComponentColumns.test.ts`: update the expected column list to end at OpAc.
