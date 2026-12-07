# Reorder Work Order Actions table columns

## What changes
The Work Order Actions table will show these columns first, in this order:
1. Order Type
2. Order Number
3. Order Description
4. System Status
5. Created Date
6. Equipment Number
7. Location Number

All other columns stay visible after them, in their current order. Nothing else changes: same data, same filters, same selection, same buttons, same SAP requests.

## Technical details
- In `src/lib/sapWorkOrders.ts`, `buildWorkOrderDisplayFields` gets a final display-only stable sort: fields whose last SAP key (or label) matches the list above move to the front in that order — AUART / Order Type, AUFNR / Order Number, KTEXT / Order Description / Short Text, system status key (e.g. STTXT / SYS_STATUS / System Status), ERDAT / Created / Creation Date, EQUNR / Equipment, TPLNR / Functional Location / Location.
- A column absent from SAP's reply is simply skipped (no new columns added, per the live-keys rule).
- Add a focused test asserting the order of the seven columns and that unmatched columns keep their relative order.
