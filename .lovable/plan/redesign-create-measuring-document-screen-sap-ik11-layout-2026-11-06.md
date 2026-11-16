# Redesign Create Measuring Document screen (SAP IK11 layout)

The current screen is a simple mock form (no SAP API connected). Only its layout and fields change; the Save/Cancel buttons keep working exactly as today.

## New layout (matching the SAP screenshot, modern styling)

Page header: "Create Measuring Document" with subtitle "General Data", Save and Cancel on the right (unchanged).

**Card 1 – General Data** (label left, value right rows)
- MeasDocument (read-only, filled by SAP after save)
- Measuring point, with Cat. box and category description on the right
- MeasPosition, with its description beside it
- Equipment (read-only text)
- Description (read-only text)

**Card 2 – Document data**
- MeasurementTime: date box / time box, and "Documtd after task" tickbox on the right
- Characteristic, with description beside it
- CharactUnit, with unit description beside it
- MeasRdg (highlighted as the main entry box)
- Target value (read-only, right-aligned)
- Valuation code: two small boxes
- Text box with a long-text button and "Long text" tickbox

**Card 3 – Additional information**
- Read by
- ProcessStatus (small box)

Styling: same compact look as the Work Order screens — section headings in a tinted header bar, labels in a fixed-width left column, compact inputs, consistent spacing. On phones, labels stack above boxes in a single column.

Removed from the screen (not in the SAP layout): Count Reading, Total Count, Attachment, separate Unit/Date boxes.

## Not changed
No SAP calls, payloads, validation or Save/Cancel behaviour change. New fields are on-screen only.

## Technical
Rewrite only `src/pages/CreateMeasuringDocument.tsx` using shadcn Card/Input/Checkbox and semantic tokens; local `Row` helper with `grid sm:grid-cols-[160px_1fr]`.
