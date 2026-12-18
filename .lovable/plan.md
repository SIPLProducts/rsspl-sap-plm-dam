# Object Part Description in Notification Change and Display

## Scope
Add Object Part Description immediately beside Object Part Code in the Object Parts table on Change and Display. Keep Create’s existing field, Item Text, Damage Parts, other tabs, validation, and SAP transports unchanged.

## Confirmed behavior
- All three modes share `src/pages/CreateNotification.tsx`. The description header and cell are currently restricted to Create.
- Loaded item rows already retain `ITEM_CODE_TEXT` and other response fields. The existing field reads the Object Part lookup’s `codeTextField` with case-insensitive row-key matching.
- The final Change projection currently sends only Object Part group/code, not description. Simply showing an editable field would not make its edits reach SAP.

## Changes
1. Show the existing description column in Change and Display as well as Create; retain its placement, sizing, and row alignment. Adjust the empty-row column span accordingly.
2. Reuse existing API target-field metadata and loaded item values, without fixed descriptions or extra lookups. Keep Display and completed notifications read-only.
3. In Change, allow description edits only when the active Change ITEMS template explicitly supports the corresponding description key. Otherwise show the returned description read-only, preserving SAP’s existing group/code-only contract.
4. Extend the final Change item projection narrowly to preserve that explicitly configured description key, its casing, user edits and explicit blanks. Do not add description keys to templates that omit them, or pass through unrelated item fields. Preserve all existing required item keys and request shaping.

## Technical details
- Presentation and field binding: `src/pages/CreateNotification.tsx`.
- Optional configured description projection: `src/lib/sapNotificationChange.ts`; use the existing configured Change template and Object Part description target key. Leave default `CHANGE_NOTIFICATION_STRUCTURE` unchanged.
- Regression coverage: extend the existing Notification mode, Object Part mapping, and Change payload tests.
- No changes to database structures or values, connection settings, endpoints, transport, other components, or historical commits.

## Checks
- Verify populated and blank descriptions from live-response fixtures in Change and Display; Display must remain locked with no Save.
- Verify supported Change description edits/clears reach the final payload, including configured casing and alternate target-field metadata.
- Verify templates without description support retain their exact existing item contract and display the value read-only.
- Check group/code selection, description refresh/clearing, independent Item Text, Damage Parts, and Create behavior remain intact.
- Run relevant tests and the platform build check, then browser checks of alignment and narrow-screen table scrolling using mocked SAP responses, without real SAP writes.

## Delivery
Provide the exact diff and check results. Do not deploy to QAS or Production; publishing waits for approval. Live SAP acceptance of optional description writes is not assumed and requires the configured SAP contract to support them.
