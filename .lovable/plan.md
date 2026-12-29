# Use Planning Plant in the Change Work Order header

## Confirmed findings
- The supplied screenshots compare the top header's Plant label with the Planning Plant input.
- The Change Work Order top summary currently labels its `IWERK` field as Plant.
- The existing Planning Plant input is bound to `IWERK`. The shared order normalizer also accepts `PLANT` as a fallback, so it must not be used to resolve this header value.

## Changes
1. Rename Plant to Planning Plant in the Change Work Order top header, retaining its current position beside Maintenance Plant.
2. Resolve this summary value only from `IWERK` through the existing header read path. Do not use `PLANT`, lowercase `plant`, or the normalized form value as substitutes. If `IWERK` is blank or absent, do not display a Plant-derived value.
3. Preserve all other header fields, row alignment, the Main Work Center correction, and Save/Cancel behavior.
4. Leave the Planning Plant input, all Create/Change request mappings, validation, API Settings, and Create/Display layouts unchanged. This request changes the top summary, not SAP write contracts.

## Technical details
- Scope the label change to the Change-only header field list in `src/pages/CreateWorkOrder.tsx`.
- Retain the `IWERK` header layout identifier and existing read accessor; do not modify shared normalizers or payload builders.
- Adjust only local header label spacing if the longer label requires it.
- No database, server-function, integration configuration, or deployment changes.

## Verification
- Test distinct `IWERK` and `PLANT` values: Planning Plant must show `IWERK` only.
- Test blank and absent `IWERK` with a populated `PLANT`: no fallback value may appear in the header.
- Check the longer label at desktop, tablet and phone widths in Light, Dark and Glass themes.
- Run focused header and existing field-binding tests, then review compilation results.
- Do not perform live SAP writes or deploy to QAS.
