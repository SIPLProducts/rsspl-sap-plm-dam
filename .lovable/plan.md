# Connect Equipment Fetch to the Measuring Point search

## What you will see
On Create Measurement Document, the search beside Measuring point opens "Restrict Value Range". Pick or type an Equipment and press Continue: the Measurement position list now shows the measuring points SAP returns for that equipment. Picking a row fills Measuring point and runs the existing point lookup. Nothing is hardcoded; an empty SAP reply shows "No entries found", and SAP errors are shown as returned.

## Field mapping (SAP reply -> list column)
- PSORT -> Measurement position
- PTTXT -> Description of measuring point
- MPTYP -> Cat
- POINT -> MeasPoint (value placed in Measuring point on select)

## Request
GET `/dam/mes_document/doc?sap-client=300` with body `{ "point": { "equnr": "<Equipment>" } }`, built from your saved "Fetch Equipment In Measuring Document" API (host, login and middleware come from API Settings as usual). If MeasPosition is typed, the returned rows are filtered on screen by it; it is not added to the SAP request.

## Not changed
Dialog design, Measuring point validation, Continue flow, Measuring Point Fetch, Document Display, Create Measurement Document, and other screens.

## Technical details
- New `src/lib/sapMeasuringEquipmentPoints.ts`: config identified as active GET to `*/mes_document/doc` whose body template has a `point` object (not by name); builds payload preserving template, sets `equnr` (case-preserving); parses array/single rows into `MeasuringPositionRow`, dropping all-blank rows.
- `sapMeasuringDocumentDisplay.ts`: exclude `point`-template configs from the Display selector so the two GET APIs on the same address never get mixed up.
- `CreateMeasuringDocument.tsx`: pass `fetchPositions` to `MeasuringPointF4Dialog`.
- Tests for config identification, payload and mapping using the reply you supplied; note rule in AGENTS.md.
