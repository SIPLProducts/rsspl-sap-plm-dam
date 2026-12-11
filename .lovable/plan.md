# Display Document from a selected Measuring Document

## What you will see
- On Measuring Documents, tick one record and press **Display Document**. The Display screen opens and loads that document from SAP straight away. With nothing ticked, the button works as today (type a number). With more than one ticked, it asks you to pick one.
- The Display screen shows SAP's actual reply: measuring point, position, description, equipment and its text, date, time, characteristic, unit, read by. If SAP sends a message or no data, that message is shown.
- Reading fields depend on SAP's DESIRI value:
  - **DESIRI = "X"**: only **Target Value** (DESIR) and **Measurement Reading** are shown.
  - **DESIRI blank**: **Counter Reading** (COUNTEREAD), **Difference** (DIFFERENCE) and **Total Counter Reading** (TOT_READ) are shown.
- Numbers like `"                 80.00"` are trimmed.

## Request sent
GET `/dam/mes_document/doc?sap-client=300` with `{"display":{"MEASDOC":"<selected document>"}}`, taken from your saved "Display Measuring Documents" API. Older saved setups with a top-level `MEASDOC` keep sending it that way.

## Open point
Your sample reply has no field for **Measurement Reading** and no TOT_READ. I will read Measurement Reading from the usual reading keys (READING, RECDV, MEAS_READING); boxes stay blank until SAP sends them. Tell me the exact key if it differs.

## Unchanged
List, filters, Create, Reverse Indicator Set, and the other measuring-document requests (List, Point Fetch, Equipment Points) keep their current behaviour.

## Technical details
- `src/lib/sapMeasuringDocumentDisplay.ts`: `buildMeasuringDocumentDisplayPayload` writes MEASDOC inside a `display` wrapper (case-insensitive) when the template has one, else top level; parser adds `desiri`, `targetValue` (DESIR), `reading`, `totalCounter` (TOT_READ). Config detection is unchanged (the `display` template is not a list/get_data/point template).
- `src/pages/MeasuringDocuments.tsx`: Display Document navigates to `/measuring-documents/display?doc=<doc>` when exactly one record is ticked (existing auto-load via `?doc=`).
- `src/pages/DisplayMeasuringDocument.tsx`: conditional rows by `desiri === 'X'`.
- Tests in `src/lib/sapMeasuringDocumentDisplay.test.ts`: wrapped payload, both DESIRI branches with the sample reply.
