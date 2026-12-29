# Reset Create Notification after Change navigation

## Confirmed cause
Create, Change, and Display routes currently render the same `CreateNotification` component without separate React keys. The screen stores loaded header values, item rows, causes, tasks, activities, and editing metadata in local state. Its Create configuration effect refreshes the configuration but does not clear the previous record, and its date/time state initializers run only on the first mount. Navigating from Change to Create can therefore retain the Change record.

## Proposed fix
1. Give Create, Change, and Display distinct screen identities so navigation between modes starts a fresh screen rather than retaining the previous form state.
2. Let Create use its existing initialization: empty record fields and row lists, current date/time defaults where already provided, blank Required End Date, and the active Create configuration.
3. Keep existing URL-based QR prefill and signed-in user handling. Clear previous notification headers, task selections, editing baselines, lookup state, errors, and result panels through normal screen initialization, not a separate partial-reset list.
4. Preserve normal editing and tab changes within an open screen. Keep Change-to-Change record hydration and its protection of user edits unchanged.

## Technical details
- Scope the implementation to distinct stable keys on the three Notification route elements in `src/App.tsx`, plus focused navigation regression tests.
- Do not key screens by every location update: ordinary interactions must not discard a draft.
- Verify that leaving Change activates the existing read cleanup, so a delayed Change response cannot populate the new Create instance.
- Do not change request builders, payload shapes, validation, SAP transports, permissions, sidebar navigation, or storage. No page reload, SQL changes, or SAP writes are needed.

## Verification
- Reproduce Change-to-Create navigation with a populated Notification; assert previous header values, description, technical objects, all row arrays, and task selections are absent in Create.
- Verify fresh Create date/time defaults, blank Required End Date, and selection of the Create configuration rather than the Change configuration.
- Repeat with unsaved Change edits and with a delayed SAP read; confirm neither appears in Create.
- Cover Display-to-Create because it shares the same screen-reuse behavior.
- Verify QR prefill still works, Create tab switching retains new user input, and returning to Change still reads the selected record.
- Run focused Notification navigation/default/loading tests and compilation checks; exercise the actual sidebar navigation in the browser at desktop and phone widths using controlled SAP replies without writes.

## Scope limits
No other screens or Notification business rules change. Publishing and QAS deployment are not included.
