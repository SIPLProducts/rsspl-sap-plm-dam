# Remove Valuation code and ProcessStatus

The screenshot shows the Measuring Document screen (Counter reading, MeasRdg, Read by), so the change applies there.

## Change
- Remove the "Valuation code" row (two empty boxes) from the reading section.
- Remove the "ProcessStatus" row from Additional information.

Nothing else changes: both boxes are currently empty and not connected to any saved value, so what is sent to SAP, validations and all other fields stay exactly the same.

## Technical details
- File: `src/pages/CreateMeasuringDocument.tsx` — delete the two `<Row>` blocks (lines ~169-174 and ~186). They have no state binding or payload mapping.
