# Work Order: live SAP search for the Revision box

## What changes
On the Work Order Create and Change screens, the **Revision** box (next to Priority) gets the same small search button that Maintenance Activity already has. Clicking it loads the revision list live from your SAP "F4S IN WORK ORDER" API (for example `00000001 - Revision Nr. 1`, `PM2026 - revision test for pm`). Picking one fills the Revision box, and that value goes to SAP as `REVNR`, the same field as today.

- No fixed list in the app: options come only from SAP's `revnr` reply.
- The user can still type a value by hand, and Display mode has no search button, the same as the other search boxes.
- If SAP fails, the existing error-and-retry message is shown.
- Nothing else changes: the other fields, checks and data sent to SAP stay the same.

## Technical details
- `src/components/shared/SapF4PickerButton.tsx`: add `'revnr'` to the field type; `workOrderF4Field('REVNR')` → `'revnr'`; label "Revision"; route `revnr` through `fetchWorkOrderF4Options` like `ilart`.
- `src/lib/sapWorkOrderF4.ts`: reuse `normalizeWorkOrderF4Options(body, 'revnr')` (same value/label shape as ilart); widen types only if needed.
- The Work Order screen already renders the picker for any key mapped by `workOrderF4Field`, so the Revision box gets the button automatically and selection reuses its existing change handler (REVNR).
- Tests: parse a `revnr` reply into options; `workOrderF4Field('REVNR') === 'revnr'`.
- Update the Work Order F4 rule in `src/lib/AGENTS.md` to cover `revnr`.
