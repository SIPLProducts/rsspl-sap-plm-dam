# Hide PRODUCTTYPE and BDTER columns in Components

On Create and Edit Work Order → Components, stop showing the last two columns, PRODUCTTYPE and BDTER.

- Only the table changes. Both values still go to SAP exactly as your API settings define them, the same way hidden Operations columns work.
- All other columns, Add, delete, Save and checks stay unchanged.

## Technical details
- Add `HIDDEN_COMPONENT_KEYS = ['PRODUCTTYPE', 'BDTER']` in `workOrderComponentColumns.ts` and skip them in the extras loop of `arrangeComponentColumns`.
- Update the column test to confirm they are excluded.
