# Measuring Point Fetch: MEASPNT request and full reply mapping

## Request
- The measuring point typed on the Create Measuring Document screen is sent as `get_data.MEASPNT` when the saved template uses MEASPNT (as yours does). Older templates with MEASDOC keep working. Other template keys are kept.

## Reply → screen (Create Measuring Document, read-only)
- Cat. ← `MPTYP` (fallback EQTYP), with `MPTYP_DES` as tooltip/text.
- MeasPosition pre-filled from `PSORT` when empty (still editable); `PSORT_DES` shown beside it.
- Equipment ← `EQUNR`; Description ← `EQKTU`.
- Characteristic ← `ATINN`, text `ATINN_DES` beside it.
- CharactUnit ← `MSEHI`, text `MESHI_DESC` beside it.
- TotalCtrReading ← `TOT_READ` (e.g. 30).
- Target value ← `DESIR` / `DESIRI` when SAP sends them.

## Not changed
- Create Measuring Document save, API Settings and other screens.

## Technical details
- `sapMeasuringPointFetch.ts`: payload writes MEASPNT if present in template else MEASDOC; `MeasuringPointDetail` gains positionText, characteristicText, unitText, categoryText, totalReading, targetValue.
- `CreateMeasuringDocument.tsx`: bind those to the existing boxes / ReadText slots.
- Update `src/test/sapMeasuringPointFetch.test.ts` with the supplied request/reply.
