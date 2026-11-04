# Planner Group / Planning Plant — SAP-style single row

## What changes
In the "Planning & Responsibilities" card (Create, Edit, Display), replace the two separate rows with one SAP-style row like the reference:

```text
Planner Group   [ INS  ] / [ 3764 ]   Instrumentation PG
```

- Label "Planner Group" on the left, same label column as the other rows.
- Planner Group box (short, free text, same as today) — then a "/" — then the Planning Plant box (short, keeps the existing SAP plant picker list).
- To the right, the Planner Group description when SAP returns one (e.g. `INNAM` / planner-group text in the live row); blank otherwise.
- Display mode: both boxes read-only, as today.

## Mapping (unchanged)
- Planner Group = `INGRP`, Planning Plant = `IWERK` — same state, same loading from SAP, same values sent on save.

## Not changed
Work Centre, Reported By, other fields, validations, payloads, API calls.

## Technical details
- `src/pages/CreateNotification.tsx`: build a combined `plannerGroup` field node (Input + "/" + existing Select, compact widths, optional description from live row `INNAM`/`INGRP_TXT` if present); set `planningPlant` node to null.
- `NotificationWorkspace.tsx` stays as is (renders `fields.planningPlant` as nothing).
- Run Notification screen tests.
