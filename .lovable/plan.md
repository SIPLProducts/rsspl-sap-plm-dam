# Change Work Order: mark only edited or new Operation/Component rows

## What changes
The Change Work Order request still sends every Operation and Component row (existing and new), but the action marker now follows these rules:

| Row | Operations marker | Components marker |
|---|---|---|
| New row (not in SAP yet) | CREATE | CREATE |
| Existing row the user edited | CHANGE | CHANGE |
| Existing row left unchanged | blank | blank |

Today every existing row is marked CHANGE, even if nothing was edited. Everything else stays the same: header fields, services, validations, the check after saving, and how the screen works.

## Marker names
The marker for Operations is OP_ACT. For Components, the request uses whichever name your saved Change template already has (your sample uses COM_ACT; COMP_ACT also works if the template uses it). No new name is added.

## Technical details
- `src/lib/sapWorkOrderChange.ts` `buildItemRow`: once a row is fully built (blanks, then live SAP values, then screen edits and External popup values), decide the marker. No live match means CREATE. Otherwise, compare each non-marker field of the built row with the live row, ignoring case/whitespace, leading zeros on numeric IDs and date formats. Any difference means CHANGE, otherwise blank.
- Look up the marker key as either OP_ACT, or COM_ACT/COMP_ACT, without case sensitivity. The existing filters that keep edits from overwriting the marker cover both names.
- Move the marker decision after the edits and External values are applied, so popup-only changes also count.
- Add tests in the existing `sapWorkOrderChange` tests:
  - an unchanged live operation or component gets a blank marker;
  - an edited one gets CHANGE;
  - a new one gets CREATE;
  - a COMP_ACT template key is honoured.
- Update the Work Order change rule in `AGENTS.md`.
