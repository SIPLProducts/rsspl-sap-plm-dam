# Fix Main Work Center (GEWRK) on Work Order Create / Edit / Display

## What is wrong
SAP's order list returns the correct Main Work Center for order 210000000280 as `GEWRK: "3750EL"`, but the screen shows `3750`.

- The Main Work Center box is tied to the `GEWRK` field from the Create Work Order API settings, and that field has no live-data link.
- Display reads `GEWRK` only from the saved API sample/template (`3750`), not from the selected order.
- Edit first checks the detail reply. When that reply has no `GEWRK`, it falls back to the same sample `3750`.
- Create starts with that sample value too. Its main Work Center value only reads `VAPLZ`, so the `GEWRK` and `VAPLZ` boxes can show different values.

The correct value already arrives with the selected order from the list (`WorkCenter` reads `GEWRK` first). The screen just never uses it for this field.

## Fix (display mapping only)
1. Link the `GEWRK` header field to the screen's existing Work Center value, the same way `VAPLZ` and `mwrk_cent` are already linked. Edit and Display will then show the selected order's live value (`3750EL`).
2. In Edit/Display, the live order data wins: first the detail reply (`GEWRK` / `VAPLZ` / `MWRK_CENT`), then the selected list row. The API sample value is used only when SAP sends nothing.
3. In Create, the starting Work Center reads `VAPLZ`, then `GEWRK`, from the configured template. The two boxes stay in sync.
4. Typing in Main Work Center keeps updating the configured `GEWRK` value sent to SAP, so the Create and Change requests keep the same keys as today. The box stays free text, and the Enter lookup behaves as before.

## Not changed
API settings, request bodies and keys, Save/Release/TECO/Business Complete/Cancel, other fields, and lookups.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: add a `GEWRK` entry to `headerBindings`. Its value is `form.WorkCenter`. Its update sets `form.WorkCenter` and also calls `updateConfiguredValue('header', 'GEWRK', value)` when the configured template has `GEWRK`.
- `createFormFromCreatePayload`: change to `WorkCenter: String(payload.VAPLZ || payload.GEWRK || '')`.
- Edit hydration (around line 404): when the detail reply has a work center, prefer it over the list row's `WorkCenter`.
- Add a test: given a list row with `GEWRK: "3750EL"` and a template with `GEWRK: "3750"`, the Edit/Display value is `3750EL`. Run the existing Work Order tests.
