# Align Equipment and Functional Location in the Change Work Order header

## Scope
Update only the two reference fields in the pictured Change Work Order header. Preserve existing values, labels, field bindings, SAP mappings, Save/Cancel behavior and other fields. Create and Display remain unchanged.

## Confirmed current layout
The header renders Equipment and Functional Location through the same reference block, using the existing `headerValue('EQUNR')` and `headerValue('TPLNR')` bindings. On wide screens that block has one column, so the fields stack vertically. The existing layout already uses two reference columns below 1100px.

## Proposed change
- Show Equipment and Functional Location side by side on one row, preserving their current order.
- Align the two labels at the top and their values beneath them, using equal spacing and the existing label sizes, colors and typography.
- Give the reference block sufficient width on wide screens; where space is limited, place that two-field row beneath the summary rather than squeezing the other fields or introducing horizontal scrolling.
- Keep both reference fields in two columns on phone screens, allowing long labels and values to wrap within their own column.
- Continue omitting blank fields as today, without inserting sample values or changing formatting.

## Technical details
Use Change-only rules in `src/styles/work-order-workspace.css` to make `.work-order-reference` a two-column grid and accommodate its width in the surrounding header layout. Keep the existing renderer, field bindings, conditional visibility, handlers, payload builders and validations unchanged. Do not modify the editable Equipment or Functional Location fields elsewhere on the screen.

## Verification
- Check loaded Equipment and Functional Location values on the same row, aligned labels and consistent spacing at desktop, tablet and phone widths.
- Check Light, Dark and Glass themes, long reference values, and either reference missing, with no horizontal overflow.
- Confirm summary/status rows and Save/Cancel remain usable, with unchanged displayed values.
- Confirm Create and Display retain their existing layouts.
- Run focused Work Order regression tests and check compilation. Use controlled browser reads; no live SAP writes or deployment.
