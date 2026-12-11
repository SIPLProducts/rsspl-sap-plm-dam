# Set Reverse Indicator on Measuring Documents

## What changes
- On Measuring Documents, tick one record and press **Reverse Indicator Set**. The app asks you to confirm, then sends `{"MEASDOC":"<selected document>"}` as a PUT to `/dam/mes_document/doc`.
- SAP's own MESSAGE (e.g. "1 measurement documents canceled, 0 measurement documents changed") is shown in a SweetAlert: green tick when TYPE = S, red error when TYPE = E/A, warning otherwise.
- The button only works with exactly one ticked record (SAP takes one MEASDOC). With several ticked, it is disabled with a hint "Select one document".
- After success the list reloads and the selection clears. Nothing is resent automatically.
- If no matching API is active in API Settings, the popup says so and nothing is sent.

## Unchanged
List, Display, Create, Equipment Points and Point Fetch requests and their API picking; filters, columns, search.

## Technical details
- New `src/lib/sapMeasuringDocumentReverse.ts`: picks the active PUT on */mes_document/doc for the active SAP system (Display/List/Points are GETs, Create is POST, so no overlap); builds body from template keeping MEASDOC key casing; sends via `callSapViaProxy` (CSRF as other writes); `parseReverseResult` → ok only when TYPE = 'S', message = MESSAGE/MSGTXT.
- `MeasuringDocuments.tsx`: replace the placeholder in `handleReverse`, add a busy state.
- Test `src/test/measuringDocumentReverse.test.ts`: exact payload, success on the sample reply, error on TYPE E, config separation from Display/Create.
- AGENTS.md rule: Reverse API = active PUT to */mes_document/doc; success only on TYPE=S.
