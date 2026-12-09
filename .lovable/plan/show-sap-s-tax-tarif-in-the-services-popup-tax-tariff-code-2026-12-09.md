# Show SAP's TAX_TARIF in the Services popup Tax Tariff Code

## What changes
- In the Services popup on Work Order Display (and Change, which reads the same SAP rows), the **Tax Tariff Code** column fills from SAP's `TAX_TARIF` reply key, in addition to the keys it already reads.

## Unchanged
- What is sent to SAP, all other service columns and mappings, and the Service No. lookup.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: add `'TAX_TARIF'` to the `TAXTARIFFCODE` column aliases.
- Small test: a live service row with `TAX_TARIF` shows that value in the Tax Tariff Code cell.
