# Default Currency to INR in the Services popup

## What changes
- **Price row (External box):** the currency box right beside Price shows **INR** when it is empty.
- **Services table, Currency column:** every service line (existing lines with an empty currency and new lines added with "+ Add line") shows **INR**.
- A currency that SAP already returned (e.g. USD) is kept as is. Users can still change INR.
- INR is a real value: when OK/Save is pressed it is sent to SAP like any typed value.

## Not changed
Layout, other fields, line actions, validations, SAP request shapes and mappings.

## Technical details
- `src/components/work-orders/OperationExternalDialog.tsx`: when seeding the draft, set `WAERS` to `INR` if blank; when seeding/adding service rows, set the Currency (`WAERS`/`CURRENCY` alias key used by the row) to `INR` if blank.
- Add a small test: empty currency becomes INR, existing SAP currency kept.
