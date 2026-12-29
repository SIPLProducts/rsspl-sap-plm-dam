# Organize the Change Work Order header

## Scope
Rearrange only the top header card shown in the screenshot on Change Work Order. Preserve its existing colors, field labels, loaded values, bindings, SAP mappings and Save/Cancel behavior. Leave the editable Order Details area, other cards, tabs, Create and Display unchanged.

## Confirmed current behavior
The header in `src/pages/CreateWorkOrder.tsx` displays eight summary fields in a wrapping list, with Equipment and Functional Location in a separate block and Save/Cancel beside them. The styles in `src/styles/work-order-workspace.css` use flexible wrapping and inline label/value pairs, so long status text pushes nearby fields onto uneven rows.

## Proposed arrangement
- Keep the page title, order number and description together at the top left.
- Place Order Type, Priority and Company Code in an aligned summary row below the title.
- Place Maintenance Plant, Plant and Main Work Center in a second aligned row.
- Give System Status and User Status separate full-width rows beneath these details, allowing long values to wrap without squeezing other fields.
- Keep Equipment and Functional Location together in a clearly aligned reference block on the right at wide widths.
- Keep Save and Cancel grouped at the upper right, with their existing handlers and enabled/disabled behavior.
- Use consistent label/value spacing and row gaps. On narrower screens, stack the reference block and actions neatly and reduce summary columns to fit without horizontal overflow.
- Continue omitting fields whose current value is blank; do not add sample values, format status text differently, truncate values or change Priority's header value to a new description.

## Technical approach
Add Change-only header layout hooks and use a grid for the summary groups, status rows, reference block and actions. Keep each field's existing `headerValue(key)` source and conditional visibility. Scope all new style rules to `.work-order-mode-change` and the top header, using existing theme tokens. Do not modify request builders, validation, data loading, field-edit handlers or shared input behavior.

## Verification
- Check loaded values, long descriptions/statuses and missing optional fields in controlled browser checks.
- Check alignment and absence of overlap or horizontal overflow at desktop, the current 889-pixel width and phone width in Light, Dark and Glass themes.
- Confirm Save/Cancel remain available with unchanged behavior, and the Priority dropdown and disabled Damage/Notif. dates cards are untouched.
- Compare Create and Display to ensure their layouts remain unchanged.
- Run relevant existing Work Order tests and review the latest compilation result.

No live SAP writes, database changes, publication or QAS deployment are included.
