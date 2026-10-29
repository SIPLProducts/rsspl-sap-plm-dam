# Components tab — SAP Component Overview layout

Applies to Create and Edit Work Order. Same approach already used for the Operations tab.

## What you will see
- SAP-style button row above the table: Gen. Data, Purch., List, Graphics, Assy, Material Where-Used, Repl., Catalog. Only Gen. Data shows the table; the others show a short "not available" note (no SAP calls).
- Columns in SAP order with SAP labels: Item, Component, Description, Lo..., Reqmt Qty, UM, IC, S..., SLoc, Plnt, OpAc, Batch, Proc. Cat.
- No `COMPONENTS[].XXX` labels and no * marks. Compact SAP grid look, Item column stays fixed when scrolling sideways.
- Every column is a typeable box.
- Any extra Components fields in your API settings (e.g. PRODUCTTYPE) still appear after the SAP columns with readable names.

## Data rules
- Columns map to API fields by their SAP key (ITEMNO/POSNR, MATNR, MATXT, MENGE, EINHEIT/MEINS, POSTP/ITEM_CAT, LGORT, WERKS, VORNR, CHARG, etc.). Mapped values go to SAP exactly as today.
- Columns with no field in your Create/Change Work Order API (likely Lo..., IC, S..., Proc. Cat.) are editable on screen only and are not sent to SAP; I will tell you which ones after building.
- Add, delete, Save, validations and request bodies unchanged.

## Technical details
- New `src/components/work-orders/workOrderComponentColumns.ts` mirroring `workOrderOperationColumns.ts` (`COMPONENT_COLUMNS`, `arrangeComponentColumns`).
- Update the Components section in `src/pages/CreateWorkOrder.tsx` to render arranged columns; unmapped columns use local per-row draft state kept out of payloads.
- Add a column-order test.
