# Re-verify Measuring Document list against the supplied API

The uploaded address, request filters and reply fields already match what the Measuring Document screen uses. This plan checks it all the way through with your exact sample and fixes any gap it finds.

## Steps
1. Run the screen with your exact sample reply (including the space-padded yearly estimate `PYEAC`) and confirm every one of the 16 fields shows in the right column.
2. Confirm Search sends all 13 filters under `list`, blanks included, to the GET address `/dam/mes_document/doc?sap-client=300`.
3. Confirm no sample or hardcoded rows appear when SAP returns nothing; the screen shows an empty state.
4. Fix only what fails these checks. Other screens, validations and SAP contracts stay unchanged.

## Technical details
- Files: `src/lib/sapMeasuringDocumentList.ts`, `src/pages/MeasuringDocuments.tsx`, `src/lib/sapMeasuringDocumentList.test.ts`.
- Add a test using the uploaded reply verbatim, asserting `PYEAC` is trimmed to `5840` and the request body carries `mdocm_to: " "` exactly as configured.
