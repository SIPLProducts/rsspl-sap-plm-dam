# Show Work Order Priority codes with descriptions

## Confirmed findings
- `src/pages/CreateWorkOrder.tsx` is shared by Create, Change, and Display. The Change/Display top-summary `PRIOK` value currently renders the raw code in its `<dd>`.
- The existing `renderPrioritySelect` already offers `1 - Very High`, `2 - High`, `3 - Medium`, and `4 - Low`, and preserves blank/nonstandard loaded values. `src/types/sap.ts` already contains the matching `PRIORITY_LABELS` mapping.
- Display can render a read-only Priority input for a lowercase `priok` mapping, while an uppercase configured `PRIOK` can use the existing disabled select. Create has its own blank/editable behavior and is outside this request.
- Existing Change payload tests verify that the selected Priority code remains under the configured `PRIOK`/`priok` key.

## Changes
1. In Change and Display Work Order, show the top-header Priority as `code - description`, for example `1 - Very High`, using the existing `PRIORITY_LABELS` mapping.
2. Apply the same presentation to Display's read-only Priority input when it would otherwise show only a code. Leave Change's editable Priority dropdown and its existing choices, selection behavior, blank handling, and nonstandard-code handling unchanged.
3. Keep the raw Priority code in form state, `PRIOK`/`priok` bindings, Change request payloads, validations, and all other fields. Unknown codes remain visible as their original code, and blank values keep their current behavior. Do not change Create or any other screen.

## Technical details
- Add a small presentation formatter that trims the code, returns `code - PRIORITY_LABELS[code]` for codes 1–4, and returns the original code for other values.
- Use the formatter only at the Change/Display top-summary render and the Display read-only Priority render paths; do not alter `renderPrioritySelect` or request builders.
- Extend `src/test/WorkOrderPriority.test.tsx` for Change and Display descriptions, selection persistence, blank/nonstandard values, and unchanged request bindings. Add the corresponding Display-header assertion in `src/test/WorkOrderDisplayHeader.test.tsx` if needed.
- No API Settings, SAP payload builders, database objects, server functions, or deployment configuration changes.

## Verification
- Run the focused Priority and Display-header tests, then the wider Work Order regression set.
- In the running preview with temporary stubbed SAP data, compare Change and Display at desktop and phone widths in Light, Dark, and Glass. Confirm `1 - Very High` appears in the top header, Display's read-only control is descriptive, Change selection still updates the code, and nonstandard codes remain unchanged.
- Confirm no layout overflow, browser errors, or build errors. Do not perform live SAP writes or deploy to QAS.
