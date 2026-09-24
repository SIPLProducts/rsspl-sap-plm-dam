# Integrate Equipment Object Type (EQART) F4

## Scope

- Keep the existing Equipment list, Create and Change screens, field order, validation, save behavior, payloads, and unrelated functionality unchanged.
- Replace only the **Object Type (EQART)** free-text field with a dynamic selector.
- Reuse the existing configured SAP F4 GET connection that already supplies `eqart`, including its URL, SAP system, middleware settings, headers, authentication, proxy secret, and timeout. No connection details or Object Type values will be hardcoded.

## Behavior

- Load options dynamically from the `eqart` section of the existing F4 response using the shared F4 loader.
- Display each option as `value - text`, including the supplied `AC - AC Unit` and `AHU - Air Handling Unit`, in SAP response order.
- Store and submit only the selected SAP value through the existing `form.objectType` state and `EQART` payload property for both Create and Change.
- Preserve the current Create default and any prefilled Change value when that value is absent from the latest F4 response, so existing Equipment behavior is not lost.
- Give EQART its own loading state and retryable error without blocking the rest of the form or Save action.

## Verification

- Reuse the existing focused parser coverage for EQART direct, wrapped, and case-insensitive response formats; add Equipment-specific coverage only if needed for the form integration.
- Verify the live selector on Create Equipment and confirm the available values and labels.
- Verify Change Equipment retains its loaded EQART value and remains editable through the selector.
- Confirm Create and Change payload normalization still sends only the selected code in `EQART` and preserves every other field.
- Run the focused F4 and Equipment payload tests plus type validation.

## Confirmed current state

- Object Type is currently a free-text input backed by `form.objectType`.
- Create and Change already submit that value through `EQART`.
- Create currently initializes Object Type to `9500`; loaded Equipment records use `ObjectType` or `EQART`, with the same fallback.
- The shared F4 helper already extracts `eqart` dynamically from direct or standard wrapped responses and handles field and option keys case-insensitively.

## Files

- Update `src/pages/CreateEquipment.tsx`.
- Extend an existing focused test only if required to cover Equipment-specific selector behavior.
- Leave API Settings, the shared F4 parser, and SAP Equipment create/change modules unchanged.
