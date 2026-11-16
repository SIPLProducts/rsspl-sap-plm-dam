# Fix "Missing values" on Measuring Document Save

## Root cause
Your key table says SAP's `RECDC` is **Counter read**. The screen, however, sends `RECDC` from **MeasRdg** and leaves the **Counter reading** box unconnected. In your screenshot you typed 67 in Counter reading and left MeasRdg empty. The app ignored the 67 and reported that the reading was missing. Measuring point (33) is read correctly.

## Fix (follows your key table)
| Screen field | SAP key |
|---|---|
| Measuring point | POINT |
| MeasPosition | PSORT |
| Text | SHORT_TEXT |
| **Counter reading** | **RECDC** |
| Documtd after task | READING_AFTER_ACTION ("X" when ticked) |

1. Link the Counter reading box to the screen values and send it as `RECDC`.
2. If Counter reading is empty, use MeasRdg instead, so the way it worked before still works.
3. Save goes ahead when Measuring point and a reading are filled in. The message will say "Measuring point and Counter reading are required."
4. Nothing else changes: the same five keys go to SAP, success counts only when SAP confirms it, nothing is resent, and Save locks after a successful create.

## Checks
- Add tests:
  - Counter reading 67 sends `RECDC: "67"`.
  - When both boxes are filled, Counter reading is the one sent.
  - With no reading, Save stops.
- Run the existing Measuring Document tests.
- Fill in your screenshot's values in the preview and confirm the warning is gone. SAP's reply will be intercepted, so no real document is created.

## Technical details
- `src/pages/CreateMeasuringDocument.tsx`: add `counter` to `doc` state, use a controlled Counter reading input, and set `reading = doc.counter.trim() || doc.reading.trim()` in `save()`. Pass that as `reading` to `createMeasuringDocument`.
- `src/lib/sapMeasuringDocumentCreate.ts` mapping (`reading` → `RECDC`) is unchanged.
