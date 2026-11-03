# Operations: External Processing popup on Ctrl key + Enter

## What you will see
In Create, Edit and Display Work Order, on the Operations tab, typing in a row's **Ctrl key** box and pressing **Enter** opens a popup titled like SAP, for example "External Processing – Operation 0010".

The layout follows the reference: a full-width **Opr. short text** row, then two columns.

```text
Opr. short text  [______________________________________]
Operation qty    [____] [unit]      Sort Term        [______]
Price            [____] [curr]      per              [___]
Material Group   [____]             Cost Element     [______]
Purch. Group     [__] / [____]      Vendor           [______]
Agreement        [____] / [__]      Info record      [______]
Recipient        [______]           Unloading Point  [__________]
Requisitioner    [______]           Tracking Number  [______]
Pl. Deliv. Time  [__] [ ] Subcontr. FW Order         [____] / [__]
                                                     [OK] [Cancel]
```

- It uses the same compact Work Order look: small labels, short inputs, a blue title bar.
- **OK** (green tick) keeps what you typed in the popup. **Cancel** (red cross) and the close button throw your changes away.
- In Display, everything in the popup is read-only and only Close is shown.
- Pressing Enter in other boxes, typing in Ctrl key, and the existing Ctrl key check all work as they do today.

## Where the values come from
- **Opr. short text** shows the same value as the row's operation text, and editing it here changes that same box, so the row and popup always match.
- **Operation qty and its unit** show the row's existing quantity and unit as read-only references.
- **All other fields** show the matching value when SAP returns it for that operation (for example vendor, material group or purchasing group). Otherwise they start empty.
- **What SAP receives:** popup-only values are kept on screen for that row and are not added to what is sent to SAP. Create and Change requests stay exactly as they are now.

## Technical details
- New `src/components/work-orders/OperationExternalDialog.tsx` (shadcn Dialog) with a slot list mapping each label to SAP aliases (LTXA1, MENGE/MEINH, PREIS/WAERS, SORTL, PEINH, MATKL, SAKTO, EKGRP/EKORG, LIFNR, KONNR/KTPNR, INFNR, WEMPF, ABLAD, BEDNR, AFNAM, PLIFZ, LOSVG flag, FRAMEORDER/FW position).
- `CreateWorkOrder.tsx` operations table: on the STEUS column's input, add `onKeyDown` (Enter only), and open the dialog for that row index. Do not change the existing `onChange` or the Ctrl key check.
- Initial values come from the live/configured operation row via `pickByAliases`. OK writes only:
  - LTXA1, through the row's existing update path;
  - other values, into `uiFields` under `operations.{idx}.ext.{KEY}`, which are UI drafts and stay out of writes, following the project rule.
- Scoped styles in `work-order-workspace.css`.
- Add a test: Enter in Ctrl key opens the dialog with the row's text; OK leaves the Change/Create request keys unchanged.
