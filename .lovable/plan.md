# Make Component Fetch independent of entry order

## Confirmed behavior
The Component table already has separate Material and Quantity inputs. Component Fetch currently runs on Material Enter/blur or material selection, but not on Quantity confirmation. Its duplicate-request guard tracks only the material number, so changing quantity for the same material can skip the required refresh. The request builder already sends the current quantity as `MENGE`.

## Changes
- Keep Material Number and Quantity as separate editable fields in Create and Change Work Order.
- Trigger Component Fetch when the user confirms either field with Enter or leaves it, using the latest entered values.
- Material first: preserve the existing material lookup, then refresh matching details when quantity is entered or changed.
- Quantity first: retain the entered quantity without fetching until a material number is available; confirming material then fetches using both values.
- Refetch when the same material's quantity changes. Suppress duplicate requests only when the lookup inputs are unchanged.
- Preserve material selection, popup autofill, quantity validation, existing messages and all seven configured request keys.
- Ignore outdated replies when lookup inputs change or a component row is removed. Allow an unsuccessful lookup to be tried again.
- Keep Display read-only and leave Create/Change save payloads and unrelated lookups unchanged.

## Technical approach
Update the component lookup identity to include material, quantity and its existing request context. Wire Enter/blur to both material and quantity across mapped and UI-only component-field render paths. Use current row values when sending and checking replies, retaining the existing sequence guards and configured SAP transport.

## Verification
- Add focused tests for both entry orders, quantity changes with the same material, unchanged-input duplicate suppression and stale replies.
- Run Component Fetch payload, parsing and relevant Work Order regression tests.
- Exercise both entry orders on Create and Change screens with controlled SAP replies; inspect sent Material/Quantity values and displayed matching details.
- Confirm the latest build checks pass. Live SAP acceptance and QAS deployment are separate from these controlled checks.
