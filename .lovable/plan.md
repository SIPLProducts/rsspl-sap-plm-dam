# Make the Order Confirmation OP Text field more compact

## What changes

The OP Text column in the Order Confirmation table is currently sized for 40 characters. It will be reduced to about 24 characters wide, so the table takes less horizontal space while operation texts such as "Gearbox Oil Level Check" still read in full.

- The OP Text field and its column shrink together, so the column stays aligned with its header and with the frozen columns to its left.
- Both operation-text variants (the ones the screen currently treats as OP Text) get the same new width.
- Every other column keeps its present width.

## What stays the same

- Selection, Select All, Save, Fetch, Change order, Actual Data, and the normal Cancel button.
- All SAP requests, field mappings, and validations.
- Row heights, column order, frozen columns, and horizontal table scrolling.
- The separate Cancel PM Order Confirmation screen.

## How it is verified

- The existing selection and frozen-column tests still pass.
- A controlled browser check measures that 24 wide uppercase characters fit inside the field without internal scrolling, that the frozen columns still line up, and that Save still sends only the selected lines.
- Desktop and narrow-screen screenshots are reviewed for overflow.

## Technical details

- In `src/pages/OrderConfirmation.tsx`, the OP Text header `<th>` and body `<td>` currently carry `min-w-[41rem]`, and the field carries `w-[40rem] min-w-[40rem]`. These become `min-w-[25rem]` and `w-[24rem] min-w-[24rem]`.
- Frozen-column `left` offsets are measured from rendered header widths at runtime, so no offset constant needs editing.
- The frozen-column test stubs header widths, so it is unaffected by the new size.
- The browser check uses a canvas measurement of the app's table font (IBM Plex Sans 13px) to confirm 24 characters fit, rather than assuming a nominal CSS character width.
