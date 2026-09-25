# Work Center Cost Center F4 Integration

## Goal
Replace the Work Center **Cost Center (KOSTL)** free-text field with a live selector populated by the existing configured F4 API, without changing any other Work Center behavior.

## Implementation
- Reuse the existing shared F4 integration to request the `kostl` values through the active API Settings and middleware configuration.
- Add independent loading, error, and retry handling for the Cost Center selector so it does not interfere with the existing Work Center (ARBPL) selector.
- Display each SAP option as `value - description`, preserving the order returned by SAP and filtering blank values through the shared parser.
- Keep the currently loaded Cost Center available when editing a Work Center, even if it is absent from the latest F4 response.
- Continue storing only the selected SAP code in the existing `item.kostl` field.

## Preserved Behavior
- Create requests will continue sending `items[].kostl` with the existing payload shape.
- Change requests will continue sending `CHANGE.items[].kostl` with the existing payload shape.
- Existing Work Center fields, validation, record loading, save behavior, and ARBPL selector will remain unchanged.

## Verification
- Extend focused coverage only if needed for any uncovered KOSTL response shape; the shared parser already has KOSTL order and case-insensitivity tests.
- Verify Create mode dynamically displays the supplied values, including `3750010101 - Hyd.MSW.Sol.Eng.Adm`.
- Verify selecting an option updates KOSTL while loaded edit values remain preserved.
- Confirm focused tests, type checks, preview build, and the Work Center create/edit screen pass without regressions.
