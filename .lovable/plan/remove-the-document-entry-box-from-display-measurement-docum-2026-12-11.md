# Remove the Document entry box from Display Measurement Document

## What changes
- When you open Display Measurement Document from a ticked record, the **Document** box (MeasDocument number field and Display button) is no longer shown. The screen loads that record from SAP and shows its details right away.
- While the record loads, a loading spinner appears. If SAP sends a message or nothing comes back (for example "SAP returned an empty reply."), that message appears on its own card at the top.
- If you press Display Document without ticking a record, the screen tells you to go back and pick one, with the Back button.

## Unchanged
The request sent to SAP, how the reply is read, the reading fields that depend on DESIRI, the Back button and the Measuring Documents list all stay the same.

## Technical details
- `src/pages/DisplayMeasuringDocument.tsx`: remove the "Document" `Section` (input + Display button); auto-load from `?doc=` stays; render loading / error / "Select a document on Measuring Documents" states in a plain card.
- `src/pages/MeasuringDocuments.tsx`: Display Document is disabled unless exactly one record is ticked.
