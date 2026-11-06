# Even out spacing on the Create Measuring Document screen

Layout and styling only. Fields, their order and Save/Cancel behaviour stay as they are.

## What looks off today
- Rows are different heights: rows with boxes are taller than Equipment/Description.
- Boxes come in many different widths (Point ID, Position, Characteristic, Unit and Reading don't line up).
- "Cat." and "Documtd after task" sit at the far right edge, leaving a large empty gap.
- There's too much gap between the labels and the boxes, and the cards stretch very wide.

## Fixes
- Every row is the same height (36px), with the label centred vertically, including the read-only rows.
- Labels sit in a 150px column, so every box starts at the same left edge.
- Three box widths only: standard (260px) for most fields, short (120px) for Unit/Cat./Valuation, and full-width for Text. Date and time together match the standard width plus the gap.
- "Cat." and "Documtd after task" sit right after their boxes with a fixed 16px gap, not pushed to the far edge.
- Boxes are a consistent 32px tall, with lighter row dividers and even padding inside the cards.
- The cards are limited to about 760px wide so the form stays compact. The three cards keep equal gaps between them.
- On phones, labels stack above full-width boxes.

## Technical
Edit only `src/pages/CreateMeasuringDocument.tsx`: `Row` gets a fixed `min-h-9` and `grid-cols-[150px_1fr]`, and width constants (`W_STD`, `W_SHORT`) replace the ad-hoc widths. Remove `sm:ml-auto`, force `h-8` with `!h-8` against the global input sizing, and set the container to `max-w-3xl`.
