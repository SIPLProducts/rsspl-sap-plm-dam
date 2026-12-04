# Work Order: show SAP Malfunction, Damage, Cause, Notif. dates and object texts

## What's wrong
The Work Order screen looks for older SAP names (AUSVN, AUZTV, MSAUS, FEGRP, FECOD, QMDAT, EQKTX, PLTXT...). Your SAP reply uses different names (STRMLFNDATE, BREAKDOWN, D_CODE, NOTIF_DATE...), so those boxes stay empty even though SAP sends the data.

## What changes (display only)
Add the names from your SAP reply as extra lookups on the existing boxes, keeping the old names too:

| Box | SAP field(s) added |
|---|---|
| Functional Location Description | TPLNR_DESCRIPTION |
| Equipment Description | EQUNR_DESCRIPTION |
| Malf.Start / Time | STRMLFNDATE / STRMLFNTIME |
| MalfEnd / Time | ENDMLFNDATE / ENDMLFNTIME |
| Breakdown | BREAKDOWN |
| Breakdown dur. / Unit | DOWNTIME / UNIT |
| Damage group / code / text | D_CODEGRP / D_CODE / DCODE_DESCRIPTION |
| New on Damage tab: Cause group / code / text | CAUSE_CODEGRP / CAUSE_CODE / CAUSE_DESCRIPTION |
| Notif. date / Time | NOTIF_DATE / NOTIFTIME |
| Required start / end | DESSTDATE / DESENDDATE |
| Reported by (new on Notif. dates) | REPORTEDBY |

SAP blank dates like 0000-00-00 and 00:00:00 show as empty, not as fake dates. Nothing is hardcoded.

## Not changed
Payloads sent to SAP, Create/Change templates, validations, other tabs and the Notification screens.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: extend slot aliases in `sap-reference`, `sap-malfunction`, `sap-damage`, `sap-notif-dates`; add Cause slots; add new keys to `workOrderFieldGroup` malfunction bucket. Aliases are lookup-only, never request keys.
- Confirm the slot renderer treats zero dates/times as blank; reuse existing clean-date helper if not.
- Test: feed the uploaded response row and assert each listed box receives its SAP value.
