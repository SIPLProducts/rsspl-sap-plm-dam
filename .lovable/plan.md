# Always show all returned columns in the Time confirmation table

## Root cause
The table only shows a column when at least one fetched line has a non-empty value. For order 210000000334, SAP returns `FINAL_CONFIRMATION`, `NO_REMAINING_WORK` and `CLEAR_OPEN_RESERVATIONS` as `""` on every line, so those three checkbox columns are hidden. The same rule also hides any other column that is empty on every line. The rows are not dropped. Only the columns are hidden.

## Fix
- Show a column whenever SAP returns that field on any line, even when the value is blank, zero or an empty date.
- Blank values show as empty boxes. Yes/No fields show an unticked checkbox, so every row gets its checkboxes.
- Columns keep the same order, labels, editing, read-only identifiers and Save payload.
- The "Activity" alias rule (do not repeat Activity when OPERATION exists) and hidden keys (ORDER) stay the same.

## Technical details
- `src/lib/orderConfirmationLines.ts` `buildLineColumns`: change `present(key)` to check whether the key exists on any line (`key in line`) instead of `hasValue`. Keep the WORKHOURS/ISMNW dedupe and the Activity alias check, which still use `hasValue` on OPERATION.
- Update `src/lib/orderConfirmationLines.test.ts`: add a test showing that empty flag fields still produce flag columns, and adjust any test that expected empty columns to be dropped.
