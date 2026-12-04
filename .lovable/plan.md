# Disable "Work Order" button when the notification already has an Order Number

On the Notifications list, the "Work Order" button in each row is greyed out (not clickable) when that row's Order Number has a value, with a tooltip "Work order already created: <number>". When Order Number is empty the button works exactly as today.

The same rule applies to the "Convert to Work Order" button in the notification side panel, so both entry points behave the same.

Unchanged: permissions (button still hidden for roles without Work Order Create), the prefill when converting, all other row actions and validations.

## Technical details
- `src/pages/Notifications.tsx` lines ~631 and ~748: add `disabled={Boolean(String(n.OrderNumber ?? '').trim())}` (drawer uses `drawerRow`) and adjust `title`. Uses the normalized `OrderNumber` (AUFNR, leading zeros stripped) already on each row.
- Small helper + test asserting: row with `260000000005` → disabled; blank/missing → enabled.
