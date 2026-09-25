# Equipment Planning Plant F4 Integration

## Goal
Replace the Equipment screen’s Planning Plant (IWERK) text field with a live selector populated from the existing configured F4 API, without changing other Equipment behavior.

## Implementation
- Reuse the shared F4 loader with the `iwerk` field key; no connection details or option values will be hardcoded.
- Show each returned option as `code - description`, preserving SAP response order (for example, `0001 - Werk 0001`).
- Add independent loading, failure, and Retry states for Planning Plant so other Equipment fields remain unaffected.
- Preserve the current Create default (`1710`) and any loaded Change value when it is not present in the latest F4 response.
- Keep form state and both Create/Change payloads unchanged: only the selected code continues to be sent through `IWERK`.

## Verification
- Extend focused coverage for IWERK parsing where needed, including blank filtering, case-insensitive response keys, and SAP ordering.
- Verify the Equipment Create and Change experiences with a representative F4 response: options display correctly, selection updates the field, and existing/default values remain available.
- Confirm the focused tests, type checks, and preview build complete successfully.

## Technical details
The shared F4 parser already supports `iwerk` and the supplied response shape. The scoped change is in the Equipment form: add Planning Plant option/loading/error state following its existing SAP selector pattern, then replace only the current IWERK input control.
