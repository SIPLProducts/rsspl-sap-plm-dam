# Measuring Document Display (SAP GET by MEASDOC)

## What you get
- A new **Display Document** screen (button beside "Create Document" on Measuring Documents, route `/measuring-documents/display`).
- SAP-style initial step: enter **MeasDocument** number, press Enter or Display.
- Read-only result in the same look as Create's Document data card:
  - General Data: Measuring point (MEASURINGPOINT), Position (MEASPOSITION), Description (DESCRIPITION), Equipment (EQUIPMENT) + description (EDESCRIPITION)
  - Document data: Date + Time (DATE/TIME shown as DD.MM.YYYY / HH:MM:SS), Characteristic (CHARACTERISTIC), CharactUnit (CHARACTUNIT), Counter reading (COUNTEREAD, trimmed, right-aligned), Difference (DIFFERENCE, trimmed), Read by (READ)
- After Create succeeds, a "Display" link opens this screen with the new number.

## Response handling
- Takes the first row of SAP's array (also accepts a single object).
- Your screenshot shows SAP replying 200 with every field blank and DATE `0000-00-00` for doc 159. That reply is shown as "Document not found in SAP" — never as an empty document.
- Timeouts/errors show SAP's text; stale replies (user typed a new number) are ignored.

## API config
- Uses the configured GET to `*/mes_document/doc` (identified by address + GET, not name; Create stays on the POST). If none exists, one "Measuring Document Display" card (body `{ "MEASDOC": "" }`) is added to API Settings; your existing card is reused as-is.
- MEASDOC is filled dynamically from the typed number; other template keys are kept. Create, its payload and checks are untouched.

## Technical
- New `src/lib/sapMeasuringDocumentDisplay.ts`: select config, build payload, parse/normalize row, blank-row detection; tests next to it with your sample response and the blank reply.
- New page `src/pages/DisplayMeasuringDocument.tsx`, route in `App.tsx`, button in `MeasuringDocuments.tsx`.
- AGENTS.md rule: Display API identified by GET to `*/mes_document/doc`; all-blank rows mean not found.
