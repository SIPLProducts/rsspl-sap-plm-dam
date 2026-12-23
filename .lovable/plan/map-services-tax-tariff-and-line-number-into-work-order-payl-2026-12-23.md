# Map Services tax tariff and line number into Work Order payloads

## Confirmed findings
- The Services dialog already reads SAP `TAX_TARIF` into `TAXTARIFFCODE` and `SRV_LINE` into `LINE`.
- Create and itemized Change currently map service number, quantity, price, currency, net value and G/L account, but do not explicitly map these two fields from the dialog.
- The dialog displays sequential line numbers without storing that sequence on new rows.
- Change matches existing services by operation and service number only, and its change detection excludes tax tariff and line number.
- Legacy row-shaped Change configurations have no service-array mapping; their contract will remain unchanged.

## Implementation
1. Map each service row into both Create and itemized Change `SERVICES`:
   - `TAX_TARIF` from its Tax Tariff Code value (`TAXTARIFFCODE`, with SAP aliases supported).
   - `SRV_LINE` from its saved service line number (`LINE` / `SRV_LINE`). For new rows without a saved number, assign the displayed 10-step sequence within the operation, avoiding collisions with retained saved line numbers.
   - Preserve existing saved line identifiers rather than renumbering them after a deletion. Keep the dialog’s line display consistent with the number sent.
2. Explicitly include these two authorized fields even when an older service-row template omits them. Never create a `SERVICES` section in a Change configuration that does not support it. Do not modify stored API configurations or connection settings.
3. In Change, use operation and service line identity to distinguish repeated service numbers, retaining the existing matching fallback when older responses lack line identifiers. Include tax-tariff changes in service change detection, including an explicit clear; retain live values when no corresponding edit was supplied.
4. Preserve untouched live services for retained operations when their Services dialog has not been confirmed. Generate deletion rows only for explicit service removal or operation removal, retaining their saved identifiers. This guards against the current unmatched-row deletion behavior while adding the mappings.
5. Leave all other service fields, calculations, operation/component/header payloads, validation, CSRF handling, API selection and success handling unchanged. Do not broaden Work Order readback verification or refactor unrelated External Processing mappings.

## Verification
- Extend existing service tests for Create and Change, including operation 0020, multiple rows, tax-only edits, explicit tax clears, old templates, unchanged live values, new-row numbering and duplicate service numbers on different lines.
- Cover an unrelated change with untouched services, removal of the final service and removal of an operation; assert only intended rows receive deletion actions.
- Compare complete payloads so unrelated fields and request shapes remain unchanged.
- Check the Services dialog and captured outgoing Create/Change requests in the running app using simulated SAP responses, without sending real SAP writes.
- Confirm compilation and focused regression tests pass before reporting completion. QAS deployment and live SAP acceptance remain separate from these checks.
