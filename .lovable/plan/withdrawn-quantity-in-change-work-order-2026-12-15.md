# Withdrawn Quantity in Change Work Order

## Requested result
Show **Withdrawn Quantity** in **Change Work Order → Components → Gen. Data**, beside **Reqmt Qty**, matching the supplied reference. Populate it from each loaded component’s **WITHD_QUAN** response value. Keep it read-only and out of the Change request payload.

## Confirmed current behavior
- The existing Withdrawn Quantity column is enabled only for Display.
- The shared Components table already renders read-only columns from loaded SAP component rows without an editable field binding.
- Change Save builds its request separately from the table’s column definitions.

## Changes
1. Enable the existing response-only column for Change as well as Display; leave Create unchanged.
2. Reuse the existing scalar reader for `WITHD_QUAN`, preserving zero and returned decimal strings. Show the existing missing-value placeholder when SAP provides no quantity; do not use sample or template quantities.
3. Keep the quantity out of editable component values, drafts, edit tracking and write mappings. Do not add it to the Change template or Save body.
4. Update the existing architecture rule to reflect read-only availability in both Display and Change.

## Safeguards
Preserve all existing API selection, requests, mappings, action flags, component popups, validation and Save behavior. No additional SAP calls, configuration changes, or Production/Quality changes. The separate confirmation-description task is not included.

## Verification
- Extend the existing quantity tests to cover Change availability, Create exclusion, `5.000`, zero, missing values and case-insensitive response keys.
- Test both supported Change request shapes with loaded `WITHD_QUAN` and confirm the response-only value is not added to the outgoing payload or interpreted as an edit.
- Run focused component-column and Change-payload regression tests.
- Check a loaded Change order in the browser: correct per-row quantities, read-only cells, normal editing of adjacent fields and horizontal scrolling on desktop/mobile.
- Inspect the final Save body in a controlled browser check without performing a live SAP write; report any live SAP verification limitation.
