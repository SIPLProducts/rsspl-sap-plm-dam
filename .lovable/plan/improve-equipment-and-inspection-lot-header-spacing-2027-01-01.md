# Improve Equipment and Inspection Lot header spacing

## Scope
Adjust only the spacing and alignment of Equipment and Inspection Lot in Work Order Change and Display. Keep the current text presentation rather than adding boxes.

## Confirmed current layout
Both fields share the existing Equipment header position. Their local grid currently uses a 0.5rem gap and top alignment, with a stacked layout below 1100px. The supplied screenshot shows the two fields crowded together.

## Changes
1. Increase the horizontal separation to a clear, balanced gap of approximately 1.25rem while retaining the existing Equipment header position.
2. Align the two labels and their value baselines. Keep existing typography and display complete numbers without splitting digits.
3. Keep both fields side by side where space allows. Stack them neatly when the available width cannot accommodate both, without overlapping Functional Location or the header actions.
4. Limit all styling to this pair in Change and Display. Preserve other header field positions, card dimensions where practical, buttons, Create, and all other UI elements.
5. Leave Equipment and LOT_NO sources, read-only behavior, API mappings, validations, and request payloads untouched.

## Verification
- Check Change and Display at desktop, tablet and phone widths in Light and Glass themes.
- Confirm a clear gap, aligned labels/values, complete numbers and no overlap with adjacent fields or actions.
- Confirm missing Inspection Lot retains the existing Equipment-only display.
- Run the relevant header regression tests and check compilation after the styling change.

## Technical scope
A narrowly scoped adjustment to the existing `.work-order-equipment-lot` styles; no data, API, database or function changes.
