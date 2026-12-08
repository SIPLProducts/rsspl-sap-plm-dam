# Show only friendly field names across the app

## What changes
Every screen shows plain field names instead of SAP technical codes. For example "Operation No. (VORNR)" becomes "Operation No.", and "Work Center (ARBPL)" becomes "Work Center".

- **Fixed labels:** remove the "(CODE)" suffix from every label, table column, tooltip and placeholder. This covers Work Orders, Notifications, Equipment, Functional Location, Work Centre, Order Confirmation, Measuring Documents, Gate Pass / Requisition Letter, Inventory, Planning and reports.
- **Labels built from SAP replies:** some tables and detail panels take their columns straight from SAP (Notification list, Work Order list and details, Order Confirmation popups). These show the friendly name from the existing label dictionary. When a code has no entry, it is turned into readable words (for example "SPECIAL_STOCK" becomes "Special Stock"). I'll add dictionary entries for the codes the screens currently show.
- **Not changed:**
  - Data values such as order types (ZM02), plants (3750) and status codes. These are values, not field names.
  - API Settings, where administrators edit the SAP requests. Field codes are needed there to configure the integration.
  - Every request sent to SAP, every reply read, field mapping, validation, search and save.

## Technical details
- Add `displayFieldLabel(label)` to `src/lib/sapFieldLabels.ts`. It strips a trailing ` (KEY)` and maps bare uppercase SAP keys through `WORK_ORDER_FIELD_LABELS`, `LABELS` and the `humanizeSapField` fallback. Extend the dictionaries with Notification, Equipment, Functional Location and Work Centre keys.
- Hardcoded labels: edit the strings directly in the files that `rg "\([A-Z][A-Z0-9_]{2,}\)"` finds (CreateNotification, CreateEquipment, CreateWorkCentre, CreateFunctionalLocation, workOrderOperationColumns, NotificationWorkspace, InventoryPages and others). Never touch key/alias values, only display text.
- Dynamic labels: route column headers and field labels through `displayFieldLabel` where the rendered text comes from SAP keys. This includes the Work Order operation and component columns, the list pages, the detail grids and `title` tooltips. Data lookups keep using the raw key.
- Tests: add unit tests for `displayFieldLabel` (suffix stripping, dictionary hit, fallback, normal text unchanged). Update existing layout and label tests that assert old label text. Run the affected test files.
- Browser check: open Work Order Create (Operations, Components), Notification Create and list, Equipment, and Order Confirmation, and confirm no "(CODE)" labels remain.
