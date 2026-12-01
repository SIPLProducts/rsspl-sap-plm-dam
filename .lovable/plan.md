# Work Order Display: show every returned value in Operations, Components and Services

## Root cause
The Operations and Components tables only fill a column when that SAP key also appears in the saved Change Work Order setup. For columns your setup doesn't include, the cell stays empty even when SAP sends a value, e.g. Work Unit (ARBEH = H), No. of Capacities (ANZZL = 2), Duration (DAUNO = 8), Calculation Key, and Component Plant / Storage Location. Separately, Duration Unit is returned as `DAUNORE`, a name the screen doesn't recognize.

## Fix
- **Operations / Components**: when a column isn't in the setup, show the matching value from the SAP reply for that row. Anything you type still takes priority.
- Recognize `DAUNORE` as Duration Unit.
- **Services popup**: check it against this reply (operation 0010: service 5102626, Hiring of tractor with trolley, 10 TAG, 100 INR, net 1000, material group S_PM_HIRE, GL 420000005), and fix any field that still shows blank.
- Zero dates such as `0000-00-00` still show blank, as they do today.

## What stays the same
Column order and labels, editability, what's sent on Save, Create screen behavior, and all API setups.

## Verification
- Test with your uploaded reply: Operations row 10 shows H / 2 / 8 / H; Component row 10 shows 400000123, Shackle D-Type Cap:5 Ton, 1, NOS, L, operation 10; Services match the values above.
- Run the existing Work Order tests.

## Technical details
- `CreateWorkOrder.tsx` unmatched-column cells: `uiFields[draftKey] ?? pickByAliases(liveRow, OPERATION_COLUMNS[i].aliases)`, and the same for components (`COMPONENT_COLUMNS` aliases), where liveRow = `liveDetails.OPERATIONS/COMPONENTS[idx]`. Draft values are only stored on user edits, so Change payloads are unaffected.
- Add `DAUNORE` to the Duration Unit aliases in `workOrderOperationColumns.ts`.
- Keep the alias lookup in a small pure helper, covered by `src/test/workOrderDisplayRowMapping.test.ts` using the uploaded JSON values.
