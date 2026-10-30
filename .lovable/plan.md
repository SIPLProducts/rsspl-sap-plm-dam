# Work Order Header Data: one row split into two halves

## What you will see
Below Person responsible / Dates / Reference object, one row split 50 / 50:

```text
| Left half                         | Right half                                |
| [Malfnctn data | Damage | Notif.] | First operation                           |
|  fields for the selected tab      | Person resp. - other | Dates - other     |
```

- **Left half:** the tabbed box from your second screenshot. Malfnctn data, Damage and Notif. dates are tabs, and the fields for the selected tab show underneath.
- **Right half:** the three cards from your third screenshot. First operation sits on top across the full half. Person responsible – other fields and Dates – other fields sit side by side below it.
- On small screens the two halves stack, left half first.
- Applies to Create, Edit and Display. No fields, values, buttons or SAP behaviour change.

## Technical details
- `CreateWorkOrder.tsx` Header Data: render the malfunction/damage/notif group as one tabbed card again (reusing the existing subtab state), wrapped in a left column. Wrap First operation and the two "other fields" cards in a right column.
- `work-order-workspace.css`: add a 2-column grid for the row (`1fr 1fr`, one column under 1024px). Inside the right column, First operation spans 2 columns and the two small cards share the row beneath. Remove the 6-card row rules.
- Check the layout with screenshots in Light, Dark and Glass.
