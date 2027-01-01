# ABC Indicator dropdown for Create and Change Work Order

## Scope
Replace only the ABC Indicator input under Location in Create Work Order and Change Work Order with a dropdown. Keep its current position, compact height, surrounding fields and description field unchanged. Display Work Order stays read-only and unchanged.

## Dropdown choices
Use the six options shown in the supplied SAP screenshot, in this order:

| API value | Dropdown label |
| --- | --- |
| 1 | 1 - High |
| 2 | 2 - Medium |
| 3 | 3 - Low |
| A | A - High Critical |
| B | B - Medium Critical |
| C | C - Low Critical |

Keep blank values blank, allow clearing the selection, and do not default to the first option. Preserve an existing fetched or configured code outside these six choices rather than silently replacing it.

## Implementation
1. Add a shared option list and use the existing themed Select controls for this Location field in Create and Change only. Give the dropdown the accessible name ABC Indicator. Keep the closed control compact; show full option labels in the open list without widening other fields.
2. Reuse the current Location value and change handlers so configured bindings, fetched ABCIND values, user edits and intentional clears retain their current precedence.
3. Retain the existing Location extraction and payload builders: send only the selected code as ABCINDIC, never its description. Preserve both Change payload shapes, envelopes, arrays, other mappings, validations and save verification. No new endpoint or API lookup is needed for the screenshot-provided options.

## Verification
- Test all six selections in Create and Change and assert that each exact code reaches ABCINDIC in the existing payload builders.
- Test fetched-value selection, preservation of an unfamiliar loaded code, explicit clearing, and blank inputs without automatic selection.
- Update the affected existing field tests to locate the dropdown rather than a textbox; retain Display read-only and Sort Field regression coverage.
- Check Create and Change Location in the preview at desktop and narrow widths, including Glass theme. Exercise Save with intercepted requests to confirm the selected code and blank clears, without live SAP writes.
- Confirm clean build checks and passing focused tests before completion.

## Technical boundaries
The shared Location renderer currently uses a text input, and both request builders already receive ABCINDIC through collectLocationValues and applyWorkOrderLocation. Limit the change to dropdown presentation and tests unless verification identifies an issue in that same value handoff. Do not alter other screens, SAP settings, middleware or stored data.
