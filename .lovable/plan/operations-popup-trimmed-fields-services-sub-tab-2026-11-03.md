# Operations popup: trimmed fields + Services sub-tab

## What changes
The External Processing popup (opened by pressing Enter in an operation's Ctrl key box) is restyled to match the SAP screenshot and shows only the listed fields.

**Top section ("External" tab look)**
- Left: Operation Qty + Unit, Price + Currency, Per, Material Group, Purchasing Group
- Right: Vendor, Cost Element, Requisitioner, Tracking Number, FW Order
- Removed from the popup: Opr. short text, Sort Term, Agreement, Recipient, Info record, Unloading Point, Pl. Deliv. Time, Subcontr.

**Lower section: "Services" sub-tab** (tab strip styled like the screenshot, Services only)
- Compact table with columns: Line, Service No., Short Text, Quantity, Unit, Gross Price, Currency, Cost Element, Net Value, Tax Tariff Code
- Lines numbered 10, 20, ... with an "Add line" / remove line control; rows prefilled from SAP service rows for that operation when SAP returns them, otherwise one empty line 10.
- Read-only in Display.

## What stays the same
- Ctrl key Enter behaviour, OK / Cancel buttons, Operations table, saving, SAP payloads, validations and all APIs.
- Popup values (including services) remain screen-only drafts and are not sent to SAP, exactly as today. The short text keeps being edited only in the Operations table.

## Technical details
- Edit `src/components/work-orders/OperationExternalDialog.tsx`: reduce `EXTERNAL_FIELD_ALIASES` render set to PREIS/WAERS/PEINH/MATKL/EKGRP/EKORG/LIFNR/SAKTO/AFNAM/BEDNR/FRAMEORDER/FRAMEITEM; add a services grid stored as drafts `ext.SERVICES` (JSON) under the existing `operations.{idx}.ext.*` keys, already excluded from change edits by the `ext.` guard. Service aliases: EXTROW/SRVPOS/KTEXT1/MENGE/MEINS/BRTWR/WAERS/SAKTO/NETWR/TAXTARIFFCODE, read from live `SERVICES`/`ESLL` arrays if present.
- `onConfirm` keeps passing the unchanged short text so payloads stay identical.
- Update `src/test/OperationExternalDialog.test.tsx` for the new field set and Services columns.
