# Blank fields on Work Order Create until the user fills them

## What changes
On the Create Work Order screen, boxes in the Operations and Components rows (and in the header) no longer start with sample values from the saved setup or with built-in defaults such as Work 8, Capacities 2, Duration 8, Work 1, Unit H, Quantity 1 or Unit EA. They stay empty until you type or pick a value.

These are kept as they are, because they are needed or calculated:
- Operation numbers (0010, 0020…) and component item numbers.
- The Basic Start and Finish dates, which default to today.
- Values carried over from a Notification when you create the order from one.
- Work, which still fills in automatically as Capacities × Duration.

Change and Display still show the live SAP values. Validations stay the same, so required fields still have to be filled before saving.

## What reaches SAP
The request keeps the same keys and structure. SAP-only fields that the screen does not show keep their configured values. A box left blank is sent blank, the same way other blank boxes are sent today.

## Technical details
- `CreateWorkOrder.tsx` (create mode only):
  - Header: `createFormFromCreatePayload(createTemplate)` keeps only the keys a prefill supplied. Visible form fields start as `''`. Dates still go through `withDefaultWorkOrderDates`.
  - Rows: in `createOperationsFromPayload` / `createComponentsFromPayload` and in the configured `OPERATIONS[0]` / `COMPONENTS[0]` used for display, set every key bound to a visible column to `''`, except ACTIVITY / ITEMNO. Hidden keys (`HIDDEN_*_KEYS` and unshown template keys) are untouched.
  - `addOperation` / `addComponent`: new rows get `''` instead of 1 / 1 / 'H' / 1 / 'EA'. Hidden keys still come from `rows[0]`.
- Numeric blanks: the visible model uses `''`, so inputs render empty instead of 0. The payload builder already handles blanks.
- Test: a create-mode row built from a template with sample values has blank visible fields and keeps a hidden template key.
