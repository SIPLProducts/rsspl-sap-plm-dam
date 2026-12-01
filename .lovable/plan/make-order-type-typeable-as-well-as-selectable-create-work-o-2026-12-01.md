# Make Order Type typeable as well as selectable (Create Work Order)

## What changes
- The Order Type box on Create Work Order becomes a text box you can type into (for example any SAP order type like ZM02), with the existing choices (YBA1, ZM01, PM01, PM02, PM03) still offered as a pick list under the box.
- The box starts empty; nothing is filled in automatically. Text is uppercased and limited to 4 characters, like SAP order types.
- Order Type stays required: Save still refuses an empty Order Type, as today.
- Change keeps its current editable Order Type box; Display stays read-only.
- What is sent to SAP is unchanged: the value still goes to AUART.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: replace the fixed `<Select>` for `AUART` with an `<Input list="work-order-order-types">` plus a `<datalist>` of the five existing options; `onChange` -> `value.toUpperCase().slice(0, 4)`. Same id/label so the existing required check and payload mapping (`setWhenDefined('AUART', screen.OrderType)`) are untouched.
- Confirm no initial value is injected (Create template is blanked via `blankLeaves`; prefill only sets OrderType when Convert to Work Order provides one — kept).
- Add a small test: Create form starts with blank OrderType and a typed value maps to AUART.
