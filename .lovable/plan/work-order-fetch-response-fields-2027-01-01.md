# Work Order Fetch response fields

## Goal
Display the six supplied SAP response fields in Work Order Change and Display without changing requests, validations, or other fields. Create remains unchanged.

## Changes
1. Extend response-to-screen mapping for the existing Location fields:
   - `ABCIND` → **ABC Indicator**.
   - `SORTFIELD` → **Sort Field**.
2. Extend response-to-screen mapping in Control → Parameters:
   - `CATEGORY_IND` → **Category Ind**.
   - `PROFWOC` → **Maint. Profile**.
   - `PROFEXT` → **Extern. Profile**.
   - `PROFMAT` → **Mat. Profile**.
3. Use the existing field positions and input sizes. Avoid duplicate fields or changes to adjacent controls, tabs, and header layout.
4. Read these values from the selected order's fetched SAP response, preserving leading zeros and displaying missing, null, or blank values as empty. Do not substitute saved template samples or invented values.
5. Keep existing bindings and legacy response mappings intact. The supplied response keys take precedence when present, including an explicit blank; legacy response aliases remain available when the supplied key is absent. Do not add these response keys to Create or Change write payloads. Display stays read-only; existing Change editing behavior and supported write mappings remain unchanged.

## Technical details
- The full SAP row is already retained as `SapResponse` and loaded into `liveDetails`.
- Location currently uses `ABCKZ` and `EQFNR`; Control currently uses `AUTYP`, `MAINT_PROFILE`, `EXT_PROFILE`, and `MAT_PROFILE`.
- Add a fetch-response display mapping separate from configured write-field selection so a template value or an old configured key cannot hide the fetched value or introduce a new write key.
- Keep Create labels and behavior unchanged; apply the requested Control labels in Change and Display.
- No API endpoint, request template, database, or middleware changes are needed.

## Verification
- Test all six keys in Change and Display, including leading zeros, explicit blanks, nulls, missing keys, and conflicting legacy/template values.
- Check that existing legacy mappings still work when new keys are absent, and that Create and Change request builders remain unchanged.
- Open Location and Control in the running app with controlled SAP replies to verify placement, values, read-only Display behavior, and layout at desktop and narrow widths.
- Run focused regression tests and confirm a clean compilation result.
