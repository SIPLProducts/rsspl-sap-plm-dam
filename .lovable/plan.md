# Fix Work Order Component item numbering

## Diagnosis
The screenshot shows the **Item** number, not an equipment serial number. The first component comes from the Create template. `blankLeaves()` clears its string values, including `ITEMNO`, before the component is loaded. Later rows are added through a separate handler that explicitly assigns `0020`, `0030`, and so on. This explains the blank first item followed by numbered rows.

The Add handler also calculates numbers from the row count, which can reuse an existing number after a row is removed.

## Changes
1. Initialize every new Create component with a four-digit item number: `0010`, `0020`, `0030`, and so on. Apply the same initialization to both the initial template and the refreshed configuration.
2. Keep component state and the configured component rows aligned so the displayed number is also used by Component Fetch and the existing Create payload mapping.
3. When adding a component, choose the next unused number above the existing item numbers rather than relying only on the row count. Removing a row must not renumber the remaining items.
4. Preserve existing SAP item numbers in Change and Display. Do not replace saved item identities with display indexes.

## Boundaries
Keep the existing item-number editing behavior, other component values, Operations, Services, validations, endpoint selection, authentication, and SAP request shapes unchanged. No changes to saved API configurations or QAS data.

## Verification
- Add focused regression tests for the first item, multiple initialized items, configuration refresh, and adding after deletion without duplicate numbers.
- Verify that existing Change/Display item numbers remain unchanged and the existing Create mapping receives the displayed item number.
- Check the running Create screen: the first Item shows `0010`, additional rows are numbered, and removing then adding a row does not duplicate a number. Use controlled responses without live SAP writes.
- Run relevant existing tests and check the latest build results.
