# Measuring Point Fetch on the Measuring Document screen

## What you will see
- On the first (initial) screen, after typing a Measuring point and pressing Enter, leaving the box, or tapping Continue, the app asks SAP for that point's details.
- The detail form then shows the SAP values, read-only:
  - MeasPosition (PSORT)
  - Characteristic (ATINN)
  - Unit of Measurement (MSEHI)
  - Equipment number (EQUNR) and Equipment short text (EQKTU)
  - Equipment category (EQTYP)
- If SAP finds nothing, or the call fails, a short message shows SAP's reply and you can still continue and type values yourself, as today.
- Create, Display, Save, validations and the Create payload stay as they are. The fetched MeasPosition fills the existing MeasPosition box, so it is sent as `PSORT` only if you keep it.

## How the right API is picked (no hardcoding)
Display and this fetch both use GET on `/mes_document/doc`. The app tells them apart by the request template saved in API Settings:
- Measuring Point Fetch: template has a `get_data` wrapper, e.g. `{ "get_data": { "MEASDOC": "" } }`.
- Document Display: template without `get_data` (unchanged).
The typed measuring point goes into the `MEASDOC` key inside the saved template; nothing else is added. Your existing "Measuring Point Fetch data" card is used as is. A built-in card is added to API Settings only when no such card exists.

## Technical details
- New `src/lib/sapMeasuringPointFetch.ts`: config detection (GET + `/mes_document/doc` + `get_data` object in body template), payload builder (case-insensitive `MEASDOC` inside `get_data`), tolerant parser (object or first array row, trims values, all-blank = not found), fetch function using `callSapViaProxy`.
- `sapMeasuringDocumentDisplay.ts`: exclude `get_data` templates from Display selection so the two never collide.
- `CreateMeasuringDocument.tsx`: trigger fetch with stale-response guard, fill new read-only Equipment/Characteristic/Unit/Category fields and MeasPosition.
- Tests for selection, payload shape and response mapping using the sample reply.
- Record the identification rule in AGENTS.md.
