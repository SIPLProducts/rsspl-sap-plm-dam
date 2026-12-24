# Consecutive serial numbers in Components and Operations

## Requested behavior
Show **10, 20, 30, 40, ...** in the first number column of both Work Order tabs. The first visible row always shows **10**. After deleting the middle row of 10, 20, 30, the remaining rows show **10, 20**.

## Current state
Both tables currently render their number controls from component or operation values, configured rows, or live SAP rows. These are SAP item/operation identities, not independent consecutive display serials. New numbers currently use four-digit formatting such as 0010 and 0020.

## Changes
1. Render a read-only, display-only serial in the first number column of Components and Operations, calculated as `(visible row index + 1) × 10`, without leading zeros.
2. Apply this consistently in Create, Change, and Display, including configured-field and fallback-field layouts. Keep the existing column labels and visual styling.
3. Recalculate visible serials automatically after adding or removing rows. Serial numbers are no longer manually editable because they represent row position.
4. Keep original component item numbers and operation numbers separately in the existing row state. Do not overwrite or renumber them when visible serials change.
5. Preserve original identifiers in Create/Change requests, Component Fetch, operation assignment, service matching, and external-processing dialogs. The Component Operation No. field remains an actual operation reference, not a row serial.

## Boundaries
No changes to SAP payload shapes, saved API configurations, SAP data, endpoint selection, authentication, validation, other table fields, or printing. Do not change existing identifier allocation as part of this display-only request.

## Verification
- Add focused tests for serials 10–40 and automatic consecutive numbering after deletion in both tabs.
- Verify with rows whose original identifiers differ from visible serials that existing payload mappings and lookup references still use original identifiers.
- Check both tabs in the running Create screen, including add, remove, tab switching, and read-only serials; check controlled Change/Display rows without live SAP writes.
- Run relevant regression tests and check the latest build results.
