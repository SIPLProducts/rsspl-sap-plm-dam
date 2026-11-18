# Work Centre Plant (SWERK) beside Work Centre

## What changes
In the **Planning & Responsibilities** card of Create / Edit / Display Notification, the Work Centre row becomes a paired row, formatted exactly like the Planner Group / Planning Plant row:

```text
Work Centre / Plant (GEWRK / SWERK)
[ GEWRK box ]  /  [ SWERK plant picker ]  plant description
```

- The left box is the existing Work Centre (GEWRK), still free text.
- The right box is the Work Centre Plant (SWERK), using the same SAP plant list and Loading / Retry behaviour the Maintenance Plant field already uses, with placeholder "SWERK".
- Display and completed-notification lock it the same as every other box.

## Not changed
- `SWERK` is already sent in Create and Change payloads from the same value; payloads, API selection, validations and readback stay identical.
- Planner Group / Planning Plant row, other cards and tabs unchanged.

## Technical
- `src/pages/CreateNotification.tsx`: rewrite the `workCentre` field block to the `plannerGroup` row pattern (Label + flex row: Input `w-24` bound to `workCentre`, "/" separator, Select `w-32` bound to `maintPlant` with `displayedMaintenancePlantOptions`, description text, error/Retry).
