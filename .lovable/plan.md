# Open the Services popup from Control Key in Work Order Display

## Cause
On the Display screen the Operations table sits inside a locked (disabled) section. A locked box cannot receive key presses, so Enter on Control Key never reaches the code that opens the External Processing / Services popup. Create and Change are not locked, so it works there.

## Fix
- In Display mode, keep every box in the Operations table read-only, but let the Control Key box be focused and react to Enter.
- Enter on Control Key opens the same popup used in Create/Change, already in read-only mode, showing the operation's service rows from SAP (service number, text, quantity, unit, price, net value, GL account, material group).
- Also add a small Plus (+) button next to the Control Key box in Display that opens the same popup, as a second way in.
- Nothing in the popup can be edited or saved in Display; no SAP lookups or writes are triggered.

## Not changed
Create and Change behavior, other tabs, field labels, validations, and anything sent to SAP.

## Technical details
- `CreateWorkOrder.tsx`: the Operations `<fieldset disabled={isDisplayMode}>` disables inputs. Render the operations table outside the disabled state (or set `disabled={false}` there) and pass `readOnly={isDisplayMode}` to each operation cell input, with onChange ignored in Display. The STEUS `onKeyDown` stays as is, so `setExternalOpIndex(idx)` fires.
- Dialog already receives `readOnly={isDisplayMode}` and `onServiceLookup={undefined}` in Display.
- Plus button: rendered only in Display mode next to the STEUS cell, `onClick={() => setExternalOpIndex(idx)}`, with an accessible label like "Open services for operation N".
- Add a test: on the Display route, pressing Enter in Control Key opens the External Processing dialog with SAP service values, and inputs remain read-only.
- Verify in the browser on Display for order 210000000340, operation 0010.
