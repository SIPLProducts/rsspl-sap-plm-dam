# Component details lookup on the Work Order Components tab

## What the user gets
On the Components tab (Create and Edit), after typing a **Component** (material number) in a row and pressing **Enter** or leaving the box, the app asks SAP for that material's details and fills the row:

- Description ← `matxt`
- UM ← `einheit`
- IC (Item category) ← `item_cat`
- Plnt ← `werks`
- SLoc ← `storage_locations`

Item and OpAc are sent from the row (`ITEMNO`, `ACTIVITY`); the request's `item_cat` uses the row's current value (blank if empty). Display mode stays read-only and does not call SAP.

If SAP replies with `status` not TRUE, the row is left unchanged and SAP's `message` is shown in a small notice. Values the user typed afterwards are never overwritten by an older reply.

## API configuration
A new card **Work Order Component Fetch** is added to API Settings: POST `/dam/workorder/order?sap-client=300`, body template `{ ACTION: COMPONENT_FETCH, MATNR, item_cat, ACTIVITY, ITEMNO }`. Host, credentials and middleware are inherited as for other APIs. The request goes through the existing POST transport (with CSRF fetch). No existing API card, payload or save logic changes.

## Technical details
- New `src/lib/sapWorkOrderComponentFetch.ts`: builds the body from the configured template overlaying the row values, calls via `resolveConfig`, parses response case-insensitively (handles proxy envelope/string body), returns mapped fields or SAP message.
- The config is found by `ACTION: COMPONENT_FETCH` in its body template (not by name), so it is never confused with the Work Order detail GET or Change PUT sharing the same address.
- `CreateWorkOrder.tsx`: Component cell gets Enter/blur handler; results are applied through the existing component row update path, matched via `COMPONENT_COLUMNS` aliases; a per-row sequence guard drops stale replies.
- Tests: request body built from row values; response mapping for the exact sample reply; failed status leaves row untouched.
