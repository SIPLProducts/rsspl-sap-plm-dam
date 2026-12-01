# Work Order Display/Change: map the new Fetch reply

The Fetch reply for an order (e.g. 210000000340) now arrives as a list with one order, containing header fields plus OPERATIONS, COMPONENTS, SERVICES, COST_OVER_VIEW and OBJECT_LIST. Several of these names don't match what the screens look for today, so some tabs stay empty.

## What changes (Display and Change only)
- **Header / General Information:** order type, description, priority, notification, functional location, equipment, plants, work centres, activity type, cost centre, company code, basic start/finish dates, malfunction and breakdown fields fill from the reply. Status shows TXT04 (short) and STATUS (long text). "0000-00-00" and "00:00:00" show as blank.
- **Operations:** fills from OPERATIONS (activity, work centre, plant, control key, text, number, work, duration and units, PR number/item).
- **Components:** fills from COMPONENTS (item, activity, operation no., material, description, quantity, unit, item category, reservation number/item, storage location, plant).
- **Services:** fills from SERVICES (activity, line, service no., text, quantity, unit, price, currency, net value, material group, GL account).
- **Costs tab:** Cost overview table reads COST_OVER_VIEW.COST_DET (value category, estimated, planned, actual, currency) plus the totals row (TOTAL_COSTS_EST/PLAN/ACT).
- **Object List tab:** reads OBJECT_LIST (counter, functional location + description, equipment + description, notification, material description, short text).
- Empty values show blank; nothing is filled with defaults.

## Unchanged
Create screen, Save payloads (Change Work Order request), readback check, validations, Actions screen, other APIs and the layout.

## Technical details
- Add the new SAP names as extra aliases in `workOrderPresentation.ts` tables (COST_OVER_VIEW with nested COST_DET, OBJECT_LIST columns COUNTER/FUNCT_LOC/FUNCLOC_DISP/EQUIPMENT/EQUIDESCR/FUNCLDESCR/NOTIF_NO/MATL_DESC/SHORT_TEXT) and TXT04/STATUS header aliases.
- In the detail loader, unwrap the one-element array reply before mapping; treat SAP zero dates/times as blank (display only).
- Ensure OPERATIONS/COMPONENTS/SERVICES column readers accept the reply's keys (e.g. WORKHOURS, DAUNO/DAUNORE, MATXT, EINHEIT, ITEM_CAT, RSNUM/RSPOS) as aliases only — the write path keys stay as they are.
- Add a small test feeding the uploaded reply and checking a few mapped values (cost rows, object list, components operation, header status).
