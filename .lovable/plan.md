# Fix Notification Create so the app sends what Postman sends

## What the comparison shows
The Postman request that works sends:
- The header fields with the values that were entered, and every other field blank.
- One **blank row** in each of Items, Causes, Tasks and Activities. Every value in those rows is empty, including the sort numbers (`QLFDPOS`, `ITEM_SORT_NO`, `TASK_SORT_NO`).

When those sections are left empty, the app sends something different:
1. **Sample rows from the saved settings.** The Create template in API Settings has sample rows (COMPRESR / 0001 / "Clean Filter"). The app copies them into the request when you enter no rows. SAP then saves them, or rejects them because they don't fit the chosen equipment.
2. **Sort numbers added to empty rows.** The last fix gives every row a sort number when you save. Postman proves SAP accepts blank sort numbers on blank rows. The app was putting numbers on empty rows that SAP doesn't expect.
3. **Sample header values.** Any template field you don't fill in could still go out with its sample value instead of blank.

Together these explain why SAP returns an empty reply to the app but a proper result to Postman.

## Changes
1. **No sample data in the request.** Build the Create request from the template's structure only: same field names, casing and order, with every value blanked. Then add only what's on the screen. Non-text template values, like `QLFDPOS: 0` at the top level, keep their type.
2. **Sections with no entries:** send one blank row built from the template's row structure, the same shape Postman sends. Never send template sample values.
3. **Sections with entries:** send only the rows that were entered. Sort numbers are still filled only on rows that contain data. Fully blank rows keep blank sort numbers.
4. **Change (Edit) is not affected:** it already sends only the rows on screen. Only the shared array fallback is guarded, so template samples can never reach it either.
5. **Everything else stays the same:** the success check (`STATUS` TRUE plus `NOTIFICATION_NUMBER`) already reads this response correctly. Navigation, Edit, the list, F4 pickers, Priority, QR and the other actions are unchanged.

## Verification
- A test feeds in your exact Postman body as the template, plus the form values you used (R1, the description, equipment 100000004, Breakdown, priority 2, the long text). It checks the app's request matches the Postman body field for field.
- Tests confirm sample rows never reach Create or Change, blank rows keep blank sort numbers, and rows you enter still get numbers.
- Your Postman success response is recognised as confirmed, with number 110000000467.
- Full test suite and build. Browser check with a stand-in SAP reply only (no real SAP write). Confirming the fix live needs one test save from you.

## Technical details
- `src/lib/sapNotificationCreate.ts`: start from `blankChangeTemplateShape`-style blanking of the configured template. For each array key: use the screen rows when present, otherwise `[blankRow(template[key][0])]`.
- `src/lib/sapNotificationChange.ts` `overlayConfigured`: when the template is an array and the edits aren't, stop returning `clonePayload(template)`.
- `src/pages/CreateNotification.tsx` `buildSapPayload`: run `fillNotificationSortNumbers` only on rows with at least one non-blank value.
- Tests go in `src/test/sapNotificationCreate.test.ts`, with the Postman body as a fixture used only in tests, never as a default.
