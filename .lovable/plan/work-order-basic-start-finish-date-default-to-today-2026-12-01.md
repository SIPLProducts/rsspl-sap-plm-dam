# Work Order: Basic Start/Finish Date default to today

## What changes
When you open **Create Work Order**, Basic Start Date and Basic Finish Date are filled with today's date (your device's local date) instead of being empty. You can still change or clear them.

## What stays the same
- If a date already comes in (from Convert-to-Work-Order prefill or the saved setup), that date is kept.
- Change and Display keep showing the dates SAP returns — they are not overwritten with today, so existing orders are never changed by accident.
- Validations, the SAP request format and every other field stay as they are.

## Technical details
- In `src/pages/CreateWorkOrder.tsx`, for the Create (non-edit, no saved order) initial form, set `StartDate`/`EndDate` to local `YYYY-MM-DD` only when blank, after `applyWorkOrderPrefill`. The existing GSTRP/GLTRP bindings then send them in the current format.
- Add a small test for the "fill blank with today, keep existing" helper.
