# Object Parts: auto-fill Item Text from Object Part Code

## What changes
On the Items > Object Parts tab (Create and Change), picking an Object Part Code (e.g. "0001 — Air Filter") fills the Item Text (FETXT) box with that code's description ("Air Filter"), the same way the Damage Parts tab fills its text.

- The user can still type over Item Text afterwards; Save sends whatever is in the box.
- Changing the Object Part Group clears Item Text only if it still holds the auto-filled description (typed text is kept).
- Display stays read-only. Damage Parts, Causes, Tasks, Activities and all SAP request shapes stay the same.

## Technical details
- `src/pages/CreateNotification.tsx`, `updateF4Selection`: for `OBJECT_PART` code selection, after `updateNotificationF4Row` (which already sets `ITEM_CODE_TEXT`), also set the row's `FETXT` (case-insensitive key via `matchingRowKey`) to the selected code's text from the live F4 lookup. On group selection, clear `FETXT` only when it equals the previous auto text.
- No change to F4 loading, `validateNotificationObjectPartContract`, or payload projection; FETXT already flows into ITEMS.
- Add a small test for the helper that derives the Item Text from the selected code.
