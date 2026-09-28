# Dynamically display every Work Order Create field

## Goal
Make the Create Work Order screen render every field supplied by the active Create API configuration, without hardcoding or omitting header, operation, or component fields. Preserve the current page structure, styling, add/remove rows, save flow, edit flow, and all unrelated features.

## Confirmed current state
- The active Create Work Order configuration contains 21 header fields, 13 operation fields, and 9 component fields.
- The screen currently renders only a fixed subset: 13 header controls, 6 operation columns, and 7 component columns.
- The existing submit builder already preserves configured fields in the outgoing request, including fields not visible on screen. The missing behavior is configuration-driven display and editing.

## Implementation
1. Build a reusable Work Order field model from the active API configuration, preserving configured order, labels, data types, and required markers.
2. Split configured paths into three existing screen areas:
   - Header fields in **Order Details**
   - `OPERATIONS[]` fields in the existing **Operations** tab
   - `COMPONENTS[]` fields in the existing **Components** tab
3. Render every configured field dynamically:
   - Keep the existing specialized controls for known fields such as dates and current selectors.
   - Use an appropriate generic text or number input for newly configured fields.
   - Display API labels when provided, with a readable fallback derived from the SAP key.
4. Store values by their SAP field paths so newly added configuration fields automatically appear and remain editable without future code changes.
5. Initialize all controls from the complete configured body template and submit their latest values through the existing payload builder, preserving exact key casing, nested arrays, row metadata, and root wrappers.
6. Preserve create-only behavior, edit-mode behavior, current defaults, validation indicators, add/remove operation and component rows, response messages, navigation, and layout.

## Verification
- Add focused tests proving all currently configured fields render and round-trip into the request.
- Cover newly exposed header fields (`ANLZU`, `GEWRK`, `VAWRK`, `SWERK`, `KOSTL`, `BUKRS`, `GSUZP`), operation fields (`ARBPL`, `WERKS`, `STEUS`, `DAUNO`, `VSTTXT`, `RUECK`, `OFMNW`), and component fields (`ITEM_CAT`, `BDTER`) without hardcoded rendering lists.
- Confirm configuration changes automatically add/remove fields from the Create screen.
- Run the existing test suite and verify the complete Create Work Order flow in the preview without contacting live SAP.
