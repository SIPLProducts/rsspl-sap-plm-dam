# Widen OP Text in Order Confirmation

## Change
- Widen only the **Op. Text** column and its text fields so at least 40 characters fit without scrolling inside the field.
- Apply the same width to the existing operation-text keys, `OPERATION_SHORT_TEXT` and `LTXA1`, without changing their labels, values, edit behavior, or SAP mappings.
- Keep the current row heights, column order, frozen columns, selection controls, Save, Actual Data, and other field widths unchanged.
- Retain the table’s existing horizontal scrolling on smaller screens; the wider field must not make the whole page overflow.

## Technical details
The inspected page gives text inputs a shared small minimum width and measures frozen-column offsets from the headers. Add a local operation-text width to the header, cells, and input so the column cannot shrink; keep the existing offset measurement and table scrolling. Choose sufficient width for 40 characters in the current font, including wide uppercase characters—not merely a nominal 40-character CSS width.

## Verification
- Check 40-character operation text in the running screen and confirm the entire value fits inside the field without internal scrolling.
- Check desktop and narrow-screen table scrolling, header/body alignment, and frozen columns without changing their behavior.
- Run existing frozen-column and selection/Save tests and check the latest build diagnostics.
- Use controlled SAP responses only; do not modify API configurations or perform live SAP writes.