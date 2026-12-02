# Send Plant in the Component Fetch request

## What changes
When you type a material in a Work Order component row, the app asks SAP for that component's details. Right now that request sends `"PLANT": ""`. It will now send the **Plant** shown in the order header (for example 3750).

- Order of choice: the header **Plant \*** box, then **Planning Plant**, then the row's own Plant (Plnt) cell. If all three are empty, PLANT stays blank.
- The rest of the request stays the same: ACTION, matnr, item_cat, menge, activity, itemno.
- The PLANT key keeps the spelling from your saved template, so it goes out as `"PLANT"`.
- The fields filled from SAP's reply don't change.

## Technical details
- `src/lib/sapWorkOrderComponentFetch.ts`: add `PLANT?: string` to `ComponentFetchRow`, and add `set('PLANT', row.PLANT)` in `buildComponentFetchPayload`. The existing `keyFor` keeps the template's key.
- `src/pages/CreateWorkOrder.tsx` `lookupComponent`: pass `PLANT` from the displayed header Plant value (IWERK slot), falling back to `form.PlanningPlant`, then `componentCellValue(idx, ['WERKS','PLANT'])`.
- Add a unit test checking that `buildComponentFetchPayload` puts the given plant into the template's `PLANT` key.
