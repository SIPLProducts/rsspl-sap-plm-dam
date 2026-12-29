# Hide the highlighted Work Order Control fields

## Confirmed findings
- The screenshot highlights **Network Profile** in the Control tab's **Parameters** card and the entire **Reservations/purchase requisitions** card.
- `src/components/work-orders/workOrderPresentation.ts` defines Network Profile with alias `NETWORK_PROFILE`. The Reservations/purchase requisitions section contains only the `Res./Purc. req.` select, alias `RSORD`.
- `src/pages/CreateWorkOrder.tsx` renders these sections through the shared Create/Change/Display screen. Its `slottedPaths` uses the section catalog to prevent configured fields from being rendered again in fallback groups; removing the slots themselves could therefore expose duplicates elsewhere.
- Existing presentation-only suppression for fields such as Process Group leaves SAP values and mappings intact. The nested-response test confirms `NETWORK_PROFILE` is read from SAP response data and must not be removed from that data handling.

## Changes
1. Hide **Network Profile** from the Parameters card in Create, Change, and Display Work Order.
2. Hide the **Reservations/purchase requisitions** card, including its only visible **Res./Purc. req.** field, in all three modes.
3. Keep `NETWORK_PROFILE`, `RSORD`, their section/slot metadata, loaded values, defaults, form state, and API bindings unchanged. Do not remove the aliases from the presentation catalog or alter any request/response builder. Ensure the hidden fields do not reappear in Administrative data or other fallback groups.
4. Leave every other Control-tab section and field, all other tabs, and Create/Change/Display behavior unchanged.

## Technical details
- In `src/pages/CreateWorkOrder.tsx`, skip the `NETWORK_PROFILE` slot in `renderSapRows` and skip the `sap-reservations` section in `renderSapSection` (or the equivalent shared render path), using presentation-only conditions.
- Keep `workOrderSapSections` definitions intact so `slottedPaths` and configured-field suppression continue to work.
- Add a focused Control-tab visibility test covering Create, Change, and Display. Assert that Network Profile, Res./Purc. req., and the Reservations/purchase requisitions region are absent while Parameters, Administrative data, and neighboring fields remain present. Retain the existing nested-response and payload tests.
- No API Settings, SAP payload builders, database objects, server functions, or deployment configuration changes.

## Verification
- Run the focused Control visibility test, existing Control layout/nested-response tests, and the wider Work Order regression set.
- In the running preview with temporary stubbed SAP data, open Control in Create, Change, and Display at desktop and phone widths in Light, Dark, and Glass. Confirm the highlighted fields/card are absent, neighboring sections remain aligned, and no hidden value reappears elsewhere.
- Confirm no browser errors, layout regressions, or build errors. Do not perform live SAP writes or deploy to QAS.
