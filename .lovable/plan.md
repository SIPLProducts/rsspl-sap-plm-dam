# Services popup read-only in Work Order Display

## What changes (Display only)
- Every box in the popup (External section and Services table) shows as locked: greyed background, no edit cursor, cannot be typed into or focused for editing.
- Service values stay fully visible: long values such as Short Text ("Hiring of tractor with trolley") are no longer cut off — the box widens to fit, and hovering shows the full value.
- Already hidden in Display (kept): Add line, Remove line, OK button and service lookup.

## Not affected
- Create and Change: popup boxes stay editable exactly as today, including Enter/blur service lookup.
- No change to data mapping, what SAP receives, or how the popup opens.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: when `readOnly`, `box()` and the service table inputs get `disabled` + `bg-muted/40 cursor-default` styling, `title={value}`, and the table cells use a width based on value length (`size`) so text isn't truncated; onChange/onKeyDown/onBlur not attached.
- Add a small test that in read-only mode all popup inputs are disabled and show the SAP values, and in editable mode they are enabled.
