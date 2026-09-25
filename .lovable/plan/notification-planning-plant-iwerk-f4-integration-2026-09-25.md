# Notification Planning Plant (IWERK) F4 Integration

## Goal
Replace only the Notification screen’s Planning Plant (IWERK) text field with a live selector populated from the existing configured F4 API.

## Implementation
- Reuse the shared F4 loader with the `iwerk` field key; do not hardcode connection details or plant values.
- Display options as `code - description` in SAP response order, including values such as `0001 - Werk 0001` and `3000 - HO-Re Sustainability Limited` when returned.
- Add independent loading, failure, and Retry states so an F4 failure does not block or alter the rest of the Notification form.
- Preserve Planning Plant values populated from QR scans, URL parameters, and live SAP Change data, even when a current value is absent from the latest F4 response.
- Keep the existing form state and Create/Change contracts unchanged: the selected code continues to be submitted through `iwerk` for Create and `IWERK` through the existing Change normalizer.
- Leave Maintenance Plant and every unrelated Notification field and workflow unchanged.

## Verification
- Reuse the existing focused IWERK parser coverage for SAP order, case-insensitive keys, and blank filtering.
- Verify Create and Change behavior with a representative F4 response: options display correctly, selecting an option updates Planning Plant, and prefilled QR/edit values remain available.
- Confirm Notification payload generation is unchanged, focused tests pass, and the preview builds successfully.

## Confirmed current state
- Planning Plant is currently a free-text field backed by `planningPlant`.
- Create sends that value as `iwerk`; Change sends it through the existing `IWERK` mapping and normalizer.
- QR scans, URL parameters, and live SAP edit loading can prefill the same field.
- The shared configured F4 helper already extracts `iwerk` options from the supplied response without static fallback data.

## Technical scope
The change is isolated to `src/pages/CreateNotification.tsx`. The shared F4 parser and SAP create/change modules require no contract changes unless verification exposes an incompatibility.
