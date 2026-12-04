# Maintenance Activity from Order Type (Work Order)

## What you'll see
- On Create and Change Work Order, when you pick an Order Type (e.g. ZM06), the app asks SAP for that type's Maintenance Activity using your "Order Type Fetch" API.
- The Maintenance Activity dropdown then shows only the value(s) SAP returned (e.g. 003), with its description taken from the existing SAP search list when available.
- If SAP returns exactly one value, it is filled in automatically; you can still change it or type another.
- Before an Order Type is picked, or if SAP returns nothing / the API is not set up, the dropdown behaves exactly as today (full SAP list). A short message shows if the fetch fails.
- Display mode, opening an existing order, and what gets sent to SAP on Save stay unchanged (the chosen value still goes in ILART).

## Checks
- Small tests: the request sent is `{ "WORD_TYPE": "ZM06" }` as a GET; a reply `{ "MAINT_ACT": "003" }` (also inside a list) gives `003`; an empty reply gives no values.
- Build check; no live SAP test from my side.

## Technical details
- New `src/lib/sapWorkOrderOrderTypeActivity.ts`: find the active GET config to `*/workorder/order` whose body template has `WORD_TYPE` (fallback: name "Order Type Fetch"); send via the existing raw GET-body proxy sender; parse `MAINT_ACT` from object/array replies.
- `src/pages/CreateWorkOrder.tsx`: on user Order Type change (not initial hydration, not Display), call it with a sequence guard; store allowed ILART values; auto-fill when one.
- `SapF4PickerButton`: optional `allowedValues` prop filtering the `ilart` options; other pickers unaffected.
- Ensure `isWorkOrderLookupApi` (detail lookup) excludes the WORD_TYPE config so Work Order detail loading is not misrouted; add an `src/lib/AGENTS.md` rule.
