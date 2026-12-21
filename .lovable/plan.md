# Component Fetch request payload

## Current behavior
- The active Component Fetch configuration is selected by `ACTION=COMPONENT_FETCH` in its POST body template, and the existing endpoint, authentication, and proxy flow are reused.
- The request builder preserves the configured template and overlays the current material, item category, activity, item number, and plant. The Work Order screen does not supply the component quantity, so `MENGE` is not refreshed from the current row and a template sample quantity can remain.

## Changes
1. Extend the existing Component Fetch input and request builder so the screen supplies and overlays `MENGE` from the selected component’s Requirement Quantity (`MENGE`, with the existing quantity aliases available through the screen binding).
2. Keep the complete request contract explicit:
   - `ACTION`: the configured `COMPONENT_FETCH` action.
   - `MATNR`: the entered or selected component material.
   - `ITEM_CAT`: the current component item category, including an explicit blank.
   - `MENGE`: the current component requirement quantity.
   - `PLANT`: the current Planning Plant, retaining the existing component-plant fallback.
   - `ACTIVITY`: the current component operation/activity number.
   - `ITEMNO`: the current component item number.
3. Use the supplied JSON as the request shape and test example, not as hardcoded production values. Preserve configured key casing, additional template keys, stale-response protection, response mapping, popup autofill, and all Create/Change Work Order save payloads.
4. Make no database migration, API-settings rewrite, endpoint change, or unrelated integration change.

## Verification
- Add a focused payload test using the supplied values (`300007129`, blank item category, quantity `10`, plant `3704`, activity `0010`, item `0010`) and assert all seven keys and values exactly.
- Verify a current quantity replaces a different template sample, mixed-case template keys retain their casing, and unrelated configured fields remain unchanged.
- Cover the screen-to-builder quantity handoff and run the existing Component Fetch, component popup, purchasing-write, and relevant Work Order regression tests.
- Check the running Create/Change Work Order lookup with an intercepted SAP response: confirm the outgoing seven-key request and existing response autofill without issuing a live SAP write.
- Review the latest build/typecheck result before completion.

## Technical details
- Update `src/lib/sapWorkOrderComponentFetch.ts` and its focused tests.
- Update the existing `lookupComponent` call in `src/pages/CreateWorkOrder.tsx` to pass the current `MENGE` value; no new transport or API configuration is needed.
