# Functional Location and Equipment F4 on Work Order

## What you will see
- On Create and Change Work Order, the Functional Location and Equipment boxes get a small search button next to them, the same as on Create Notification.
- Clicking it opens a searchable list of values from SAP (code + description). Picking one fills the box; you can still type freely.
- While loading it shows "Loading...", and on an error it shows SAP's message with a Retry button.
- The description of the chosen value shows under the box.
- Display stays read-only: no search buttons.

## What stays the same
- The existing Enter-key equipment fetch, validations, Save payloads (TPLNR / EQUNR) and all other APIs are unchanged.
- Notification screen is not touched.

## Technical details
- Reuse `fetchFunctionalLocationF4Options('tplnr' | 'equnr')` from `src/lib/sapFunctionalLocationF4.ts` (same F4 API config as Notifications).
- Extract the Notification popover picker markup into a shared `src/components/shared/SapF4PickerButton.tsx` (options, loading, error, retry, onSelect) and use it in `CreateWorkOrder.tsx` for the TPLNR and EQUNR header fields; options load lazily on first open and are cached for the session.
- Selection calls the existing field update (`updateForm('FunctionalLocation'|'Equipment')` / `changeUiField` in edit mode), so the current flows run as if typed.
- Add a small test that selecting an option writes the code into the right field; verify in the browser on Create Work Order.
