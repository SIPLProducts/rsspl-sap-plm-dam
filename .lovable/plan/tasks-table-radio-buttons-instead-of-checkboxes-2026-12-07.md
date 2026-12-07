# Tasks table: radio buttons instead of checkboxes

On Change Notification → Items → Tasks, the Select column will use round radio buttons, so only one task can be selected at a time.

- Clicking a row's radio button selects that task and clears any other selection.
- The "Select all" checkbox in the header is removed; the header just reads "Select".
- Release Task and Complete Task work exactly as now, for the one selected task (same Item + Task numbers sent to SAP).
- Rows that can't be selected stay disabled as today.

Nothing else on the screen changes.

## Technical details
- `src/pages/CreateNotification.tsx` Tasks table: replace the header Checkbox with plain "Select" text; replace each row Checkbox with a native radio input (`type="radio"`, shared `name`, same aria-label/disabled), `onChange` → `setSelectedTaskRows([rowIndex])`.
- Selection state, action code and payloads unchanged.
