# Empty Work Order Create screen until Equipment lookup

## What changes
- Create Work Order opens with every header field empty (order type, description, priority, plants, planner group, work center, functional location, equipment, dates, activity type) and no prefilled Operations/Components rows.
- Configured fields from the API settings show empty boxes instead of the settings' example values.
- Entering an Equipment Number and pressing Enter fills Functional Location, Main Work Center, Planner Group, Planning Plant and Work Center Plant from SAP, exactly as now.
- Edit screen is unchanged: it still shows only the order's real SAP data.

## Unchanged
- Save still sends the configured request shape (all SAP keys and row structure kept); only values the user entered or the lookup filled are sent, untouched keys go blank.
- Add Operation / Add Component still add a row, now blank instead of sample text.
- Equipment lookup, Edit hydration, tabs and layout.

## Technical details
- `CreateWorkOrder.tsx`: replace sample literals in `emptyWorkOrderForm`, `createDefaultOperation`, `createDefaultComponent` with blanks (numbers 0/empty); drop the `CreatedDate` default.
- Create init: build the form from a blanked template (reuse the existing blank-leaf approach as in `blankChangeTemplateShape`) so header fields and configured values start empty; initial Operations/Components from template become `[]`.
- Payload builder keeps the complete template shape with blank leaves, overlaying form values.
- Update tests that expect sample defaults; add a test asserting empty initial fields and that Enter lookup populates them; browser-verify Create at 989px.
