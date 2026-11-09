# Fix "Missing values" on Measuring Document Save

## Root cause
In your screenshot the reading (67) is typed in **Counter reading**, while **MeasRdg** is empty. Only MeasRdg is linked to the SAP reading (`RECDC`). The Counter reading box isn't connected to anything, so the app ignores its value and the check says the reading is missing. Measuring point (33) is read correctly.

## Fix
1. Link the Counter reading box to the screen's saved values, so what you type there is kept.
2. Send SAP the reading (`RECDC`) from **MeasRdg** when it has a value, otherwise from **Counter reading**. This matches SAP IK11, where counter-type points take their reading from Counter reading.
3. Save goes ahead when Measuring point and at least one of MeasRdg or Counter reading are filled in. The message changes to "Measuring point and a reading (MeasRdg or Counter reading) are required."
4. Nothing else changes: the other fields sent, SAP-confirmed success only, no resending, and Save locks after a successful create.

## Checks
- Add a test: Counter reading 67 with MeasRdg empty sends `RECDC: "67"`. MeasRdg wins when both are filled. Neither filled stops the save.
- Run the existing Measuring Document tests.
- Open the screen in the preview, fill in your screenshot's values and confirm the warning no longer appears. SAP's reply will be intercepted, so no real document is created.

## Technical details
- `src/pages/CreateMeasuringDocument.tsx`: add `counter` to `doc` state, use a controlled Counter reading input, and set `reading = doc.reading.trim() || doc.counter.trim()` in `save()`. Pass that to `createMeasuringDocument`.
- `src/lib/sapMeasuringDocumentCreate.ts` payload mapping is unchanged.
