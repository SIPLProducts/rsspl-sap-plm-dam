# Size Maintenance Order inputs to their labels

## Requested result

Make inputs on Create Maintenance Order slightly wider than their own visible field names, rather than giving them equal widths or stretching them across available space. Apply this consistently to Description, Duration and the other fields across the screen’s tabs and tables.

## Changes

- Use each displayed label’s width plus a small, consistent allowance of approximately 24 pixels to size its input. Duration therefore stays compact, while longer labels receive wider inputs.
- Keep widths stable while typing; entered values must not enlarge the fields or shift neighbouring columns.
- Stop Description from consuming the remaining header width, while retaining its existing text-entry behaviour and complete value.
- Align table headings and their inputs using the same sizing calculation. Preserve column order, row heights and the existing frozen first columns.
- Keep labels readable and controls aligned within each section. Preserve table scrolling and allow field groups to wrap or stack on small screens without page overflow.
- Allow only the extra room necessary for date/time controls, dropdown arrows and adjacent lookup buttons to remain usable. Checkboxes, radio buttons and action buttons retain their normal sizes.

## Preserve existing functionality

Do not change values, validation, required indicators, calculations, lookup behaviour, field mappings, SAP settings or request payloads. Longer text remains editable in full even when only part is visible in the compact input. Other modules and the separate Change/Display screens remain unchanged.

## Technical details

- The central header currently uses `auto auto minmax(0, 1fr)`, which lets Description stretch. Operation columns use predefined minimum widths, and table inputs also inherit an eight-rem minimum. These rules must be addressed together rather than shrinking inputs alone.
- Introduce a presentation-only label-sizing helper using the rendered font, and apply stable widths through the header, section and table renderers in `CreateWorkOrder.tsx`. Use visible labels rather than SAP keys, row numbers or current values.
- Scope compact-width overrides in `work-order-workspace.css` to Create mode, including controls rendered inside wrappers. Override conflicting full-width/minimum-width rules without changing shared mapping or write logic.
- Keep any sizing metadata separate from form values and SAP builders.

## Verification

- Run the existing Work Order presentation and relevant operation/component tests to check that editing and existing mappings remain intact.
- Check the header, Operations, Components and remaining tabs in a controlled browser at desktop, the supplied 889-pixel width and mobile width.
- Measure representative labels and inputs, including Description and Duration, to confirm a small consistent allowance and alignment. Verify that editing values does not shift widths.
- Exercise text entry, operation calculations, dropdowns and lookup controls; inspect a controlled Save request to confirm that compact sizing adds no payload fields. Do not perform a live SAP write.
