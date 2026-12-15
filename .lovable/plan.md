# Equipment value help in Create Measuring Document

## Confirmed current behavior
- The supplied screenshot is the **Create Measurement Document: Initial screen**.
- The initial screen currently has Measuring Point but no Equipment field. Its Measuring Point value help already contains an Equipment search using the shared SAP Equipment F4 picker.
- Equipment-to-point lookup sends `point.equnr`; returned `POINT`, `PSORT`, `PTTXT` and `MPTYP` populate the measuring-point list.
- Measuring Point detail already maps `EQUNR` to equipment and `EQKTU` to its description. The existing Create request uses the measuring point and does not add an Equipment key.

## Requested change
1. Add an optional, typeable **Equipment** field immediately above **Measuring point \***, matching the existing field sizing and appearance.
2. Add the existing Equipment F4 search control. Selecting a live SAP `equnr` option fills the equipment code and shows its returned description; no sample equipment or hardcoded descriptions.
3. Pass the entered/selected equipment into Measuring Point value help so its Equipment restriction is prefilled. Keep the existing restriction dialog, manual point entry, search, selection and Continue behavior.
4. Keep equipment selections made inside the point-search dialog synchronized with the new field. When point details load successfully, display the returned `EQUNR` and `EQKTU` for that point, guarding against outdated replies overwriting a newer selection.
5. Preserve current loading, error, empty-list and retry feedback. Equipment remains optional; Measuring Point remains required.

## Preservation boundaries
- Do not add `EQUNR` or other new fields to the Create Measurement Document Save payload.
- Preserve existing lookup requests, configured API selection, SAP environment inheritance, proxy transport, authentication and CSRF handling.
- Leave date/time, Read by, readings, Save results, list/display/reversal screens and unrelated Equipment picker callers unchanged.

## Technical approach
- Update `CreateMeasuringDocument.tsx` with equipment code/description state and reuse `SapF4PickerButton` for `equnr`.
- Extend `MeasuringPointF4Dialog` with optional equipment context and a synchronization callback, keeping existing callers compatible.
- Reuse `fetchMeasuringEquipmentPoints` and `fetchMeasuringPoint`; retain their request and response keys without creating a new API.

## Verification
- Add focused behavior tests for Equipment selection, manual entry, Equipment-prefilled point searches, point selection, returned equipment details and stale-response protection.
- Assert a entered equipment code is sent as `point.equnr`, and existing point-response fields populate the selected point.
- Run existing measuring-point and document-create tests and verify Save still excludes the new Equipment field.
- Check the initial screen and Equipment → Measuring Point → Continue flow at desktop and mobile widths using controlled SAP replies; distinguish those checks from any unverified live SAP behavior.
