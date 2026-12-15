# Order Confirmation multi-select

## Current behavior
The main Order Confirmation screen already keeps a set of selected operation rows. Its individual checkboxes support multiple selections, and Save, Cancel Confirmation, and Actual Data already use that shared selection. The selection header is currently blank, so there is no Select All control.

## Changes
- Add a **Select All** checkbox to the first table header, keeping the selection column frozen with the existing sticky-column layout.
- Select every loaded operation when Select All is checked; clear all selections when it is unchecked.
- Show the header as checked when all rows are selected, partially selected when only some are selected, and unchecked when none are selected.
- Keep independent row checkboxes, with clear row-specific accessible labels, so any combination of records can be selected or deselected.
- Preserve the existing selection reset after a new order fetch and the current Save, Cancel Confirmation, Actual Data, row-editing, and double-click behavior.
- Selecting rows must only update the screen; it must not trigger confirmation, cancellation, or any other SAP request by itself.

## Technical details
- Limit the UI change to `src/pages/OrderConfirmation.tsx` and focused tests; do not change the separate Display or Cancel Confirmation screens.
- Reuse the existing `selectedLines` set and loaded `OPERATIONS` rows for Select All rather than introducing a second selection state.
- Leave API configuration selection, request templates, MASS_CREATE/MASS_CANCEL payload builders, CSRF handling, response validation, and refresh behavior unchanged.

## Verification
- Add focused UI tests for multiple individual selections, Select All, clearing all, partial selection, and individual deselection after Select All.
- Verify with controlled SAP replies that Save sends only the chosen operations, or every operation after Select All, in the existing MASS_CREATE structure.
- Run the existing Order Confirmation fetch, payload, cancellation, Actual Data, and frozen-column tests.
- Check the real screen on desktop and narrow layouts with controlled responses; confirm selection alone sends no SAP write and do not perform a live SAP write.
