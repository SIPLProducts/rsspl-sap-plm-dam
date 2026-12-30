# Compact the Person Responsible card

## Agreed direction
Narrow the Person responsible card in Create, Change and Display Work Order. Keep the existing field order, sizes, alignment and functionality rather than spreading fields across the empty area.

## Changes
- Reduce the card’s unused right-hand area on desktop, sizing it around the two paired rows with a small, consistent edge margin.
- Keep Planner Group / Planning Plant and Work Centre / Plant side by side with their existing compact boxes and slash separators.
- Keep Person Responsible, Maintenance Activity and Notification stacked in that order in the same column, preserving their label and value alignment.
- Preserve existing input widths and heights, search buttons, Notification eye-button spacing, colours, borders and heading treatment.
- Keep the removed Plant field hidden. Leave the contents and styling of Technical Object, Dates and all other cards unchanged.
- On smaller screens, fit the card within the available width without introducing page overflow or shrinking the existing controls unnecessarily.

## Technical approach
The desktop row currently assigns the middle card twice the share of either neighbour (`3fr 6fr 3fr`), while the individual responsibility fields occupy only its left column. Apply locally scoped sizing to the Person responsible card and preserve explicit control widths so narrowing its container does not resize those fields. Adjust only the containing row’s allocation where needed to avoid replacing the card’s internal blank area with an oversized gap between cards. Keep all other tabs unaffected.

No changes to field state, lookup handlers, validations, SAP keys, request builders, permissions or read-only behaviour.

## Verification
- Run the existing Person Responsible and Work Order presentation tests.
- Check Create, Change and Display at desktop and phone widths in Light, Dark and Glass themes.
- Compare field dimensions before and after; verify reduced right-hand empty space, aligned labels and values, unchanged field order, and no clipping.
- Exercise editable fields and Notification navigation with simulated SAP responses; verify Display remains read-only.
- Check the latest build results. No live SAP writes or QAS deployment are included.
