# Make Work Order Edit and Display show the same fields as Create

## What changes
Edit and Display will show exactly the fields, tabs, order and layout that Create shows. Extra fields that only appear in Edit/Display are removed from the screen. Values still come from the selected Work Order loaded live from SAP.

## Why the screens differ today
- Create builds its fields from the Create Work Order API settings.
- Edit/Display build their fields from the Change API settings (or the order details reply), so they show a different, longer list.
- Edit/Display also add extra Operations/Components columns (e.g. Activity Type, Number, Product Type, Requirement Date) that Create does not show.
- Edit/Display add an extra "Order Status" box (Sys.Status dropdown) and a fallback "Order Details" block.

## Steps
1. Use the Create API field list as the screen layout for Create, Edit and Display.
2. Fill each field in Edit/Display from the live SAP order, matching field names (with existing name aliases, ignoring upper/lower case). Fields SAP doesn't return stay blank.
3. Stop adding the extra Operations/Components columns in Edit/Display, so the tables match Create (including the already hidden PRODUCTTYPE/BDTER).
4. Remove the extra "Order Status" box and the fallback "Order Details" block from Edit/Display.
5. Keep everything else as is: the Change API still sends its full configured body on Save (hidden fields keep their loaded values), Release/TECO/Business Complete/Cancel buttons, lookups, Display read-only.
6. Add a small test that Edit/Display field list equals Create's field list for the same settings.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: `configuredFields` uses `createConfig.fields` in all modes (fallback to `detailFields` only if Create has no fields); `fieldsBySection` no longer appends `referenceColumns` in edit mode; drop the `isEditMode` Order Status section and `!configuredFields.length` fallback block.
- Values: `headerValue`/row value lookup already uses `pickByAliases(liveDetails, ...)`; extend to resolve Create keys against the live row and the Change payload so Save writes the edit into the matching Change key (case-insensitive), without adding new SAP keys.
- No change to transports, payload builders, or API settings.
