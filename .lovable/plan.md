# Work Order Operations tab: show only the 13 listed fields

## What changes (Create, Change, Display)
The Operations table shows exactly these columns, in this order, and nothing else:

1. Operation No. *
2. Work Center *
3. Plant *
4. Control Key *
5. Operation Description *
6. Actual Work (new, read-only, from SAP)
7. Work
8. Work Unit
9. No. of Capacities
10. Duration
11. Duration Unit
12. Calculation Key
13. Confirmation Number (new, read-only, from SAP)

The extra columns currently added at the end (Material Group, Purchasing Group, Component Quantity, Unit, Price, Currency, Price Unit, etc.) are removed from the table. The per-row action buttons stay as they are.

## What stays the same
Those hidden fields keep their values and still go to SAP exactly as today. No changes to payloads, mappings, validations, Save checks, line actions or the External Processing popup.

## Technical details
- `workOrderOperationColumns.ts`: insert `Actual Work` (aliases ISMNW, ACT_WORK) after Operation Description and `Confirmation Number` (RUECK, CONF_NO) at the end; remove RUECK from HIDDEN_OPERATION_KEYS display list only (it stays in payload).
- `CreateWorkOrder.tsx`: set `extraOperationKeys` to `[]` so no extra columns render; new columns without a configured field render read-only from the live SAP row via `liveRowCellValue`.
- Keep the existing Create-only Activity Type filter.
- Update/extend a test asserting the 13-column order.
