# Improve Work Order header label readability

## Scope
Increase the field-label font size in the top summary headers of Create Work Order and Change Work Order, matching the area in the supplied screenshot. Keep other fields, Display Work Order and all SAP behavior unchanged.

## Confirmed current state
- Both screens share the top header renderer, including Maintenance Plant and Plant shown in the screenshot.
- The summary labels currently use an 11px font; Equipment and Functional Location reference labels use a similarly small font.
- Change Work Order already has aligned summary groups and separate status rows. Preserve that layout.

## Changes
- Set summary and reference labels in these two top headers to 14px, with a readable line height.
- Preserve label text, existing colors, values, value font sizes, actions and field order.
- Allow natural wrapping only where needed so longer labels remain readable on narrower screens without overlapping values.
- Leave editable fields beneath the summary header, tabs, other cards and Display Work Order unchanged.

## Technical scope
Use narrowly scoped styling in `src/styles/work-order-workspace.css` for the Create and Change mode top-header summary/reference labels. Do not modify field bindings, state handlers, validation or API request builders.

## Verification
- Check computed label sizes and visual alignment on Create and Change at desktop, tablet and phone widths in Light, Dark and Glass themes.
- Check long labels/status values and the Equipment/Functional Location references for clipping and overlap.
- Confirm value typography, Save/Cancel controls, other field labels and Display retain their existing presentation.
- Run relevant existing Work Order regression tests and review compilation results.

No live SAP writes, publication or QAS deployment are included.
