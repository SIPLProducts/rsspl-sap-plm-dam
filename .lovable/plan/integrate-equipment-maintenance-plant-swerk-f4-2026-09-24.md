# Integrate Equipment Maintenance Plant (SWERK) F4

## Scope

- Replace only the **Maintenance Plant (SWERK)** free-text field on Create/Change Equipment with a dynamic selector.
- Reuse the existing configured SAP F4 GET connection and shared F4 loader. No plant values, connection details, headers, or authentication will be hardcoded.
- Leave every other Equipment field and unrelated feature unchanged.

## Behavior

- Load options dynamically from the `swerk` section of the existing F4 response.
- Display each option as `value - text`, including the supplied `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited`, in SAP response order.
- Store and submit only the selected plant code through the existing `form.maintenancePlant` state and `SWERK` payload property in both Create and Change.
- Preserve the existing `1710` Create default and any loaded Change value when it is absent from the current F4 response.
- Keep Maintenance Plant required validation, QR content, display text, save behavior, and all other field mappings unchanged.
- Give SWERK an independent loading state and retryable error so an F4 failure does not block the remaining form or replace existing values.

## Verification

- Use the existing SWERK parser coverage, which already confirms SAP order, descriptions, and case-insensitive response keys.
- Verify the Create Equipment selector shows the supplied options while retaining the current default until the user selects another value.
- Verify a selected option updates the visible plant and continues to submit only its SAP code.
- Verify Change Equipment preserves a loaded SWERK value even if it is absent from the newest option list.
- Run the focused F4 checks and type validation, then verify the selector visually on the Equipment screen.

## Confirmed current state

- Maintenance Plant is currently a required free-text field backed by `form.maintenancePlant`.
- Create initializes it to `1710`; Change loads `MaintenancePlant`, `SWERK`, or `PLANT`, with the same fallback.
- Both Create and Change already submit this state through `SWERK`.
- The same value is also used in Equipment QR content and display text.
- The shared F4 parser already supports `swerk`, filters empty entries, handles case-insensitive keys, and has focused tests for the supplied values.

## Files

- Update `src/pages/CreateEquipment.tsx` only.
- Leave API Settings, the shared F4 parser, Equipment payload modules, and unrelated screens unchanged.
