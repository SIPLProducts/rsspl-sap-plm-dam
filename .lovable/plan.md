# Separate Equipment and Inspection Lot visually

## Chosen approach
Keep the existing label-and-value text presentation and increase the space between Equipment and Inspection Lot in Work Order Change and Display. Do not introduce value boxes.

## Confirmed current state
The two fields share the existing Equipment header position. Their local grid currently uses a 0.5rem gap, and the supplied screenshot shows the labels and numbers close together.

## Changes
- Increase only the horizontal gap between these two fields to a clear, consistent spacing, targeting 1rem on desktop.
- Preserve label/value alignment, typography, the full unbroken numbers, and the existing narrow-screen stacking.
- Keep the remaining header fields and actions in their current positions. Check that the wider gap does not create overflow; use local wrapping or stacking if space is insufficient.
- Leave Create, fetched LOT_NO handling, Equipment bindings, API mappings, validations and all other fields unchanged.

## Verification
Check Change and Display at desktop and narrow widths, including Glass Theme. Confirm visible separation, complete values, no overlap with actions, and unchanged surrounding field positions. Run the existing header regression tests and confirm clean compilation.

## Technical scope
Only the narrowly scoped Equipment/Inspection Lot spacing styles should need adjustment. No data or API changes.
