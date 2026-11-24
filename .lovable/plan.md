# Add BUKRS, DAMAGE_ITEM_SORT and CAUSE_SORT_NO to Notification Create and Change

## What changes
The Notification Create (POST) and Change (PUT) requests will include the highlighted fields:

| Where | Field | Value sent |
|---|---|---|
| Header | `BUKRS` | Company Code shown on screen (from the Equipment / Functional Location fetch, else the loaded notification) |
| ITEMS rows | `DAMAGE_ITEM_SORT` | The item's own display number, e.g. `"1"`, `"2"` (same serial as its QLFDPOS, unpadded) |
| CAUSE rows | `ITEM_SORT_NO` | The item the cause belongs to (already sent; kept as today) |
| CAUSE rows | `CAUSE_SORT_NO` | The cause's own display number, 4-digit, e.g. `"0001"`, `"0002"` |

Nothing else in either payload changes: same keys, order of other fields, CSRF flow, success checks and SAP addresses.

## Technical details
- `src/lib/sapNotificationCreate.ts`: add `BUKRS` (after `MSAUS`) to `CREATE_NOTIFICATION_STRUCTURE.header` and the sample payload; add `DAMAGE_ITEM_SORT` to ITEMS and `CAUSE_SORT_NO` to CAUSE (structure + sample). In the projection, fill `DAMAGE_ITEM_SORT` from the row value or the item's QLFDPOS number without leading zeros; fill `CAUSE_SORT_NO` from the row value or the cause's 1-based position, padded to 4.
- `src/lib/sapNotificationChange.ts`: same three additions to `CHANGE_NOTIFICATION_STRUCTURE` and the ITEMS/CAUSE row mapping.
- `src/pages/CreateNotification.tsx`: when building the screen payload for Create and Change, put the displayed Company Code (`fetchedCompanyCode` / loaded BUKRS) into `BUKRS`, so blank stays blank and no template sample is sent.
- Tests: extend the existing create/change shaping tests to assert `BUKRS: "3116"`, `DAMAGE_ITEM_SORT: "1"`, and causes `CAUSE_SORT_NO: "0001"` / `"0002"`.
- Update the AGENTS rules for the Create/Change structures so they mention these keys.
