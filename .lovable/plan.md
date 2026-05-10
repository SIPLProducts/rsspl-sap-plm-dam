## Goal
Make the **Change PR (ME52N)** screen fully live by wiring it to the new **"PR Changes"** API created in API Settings. Same API name handles both:
- **GET details** — POST `{ "BANFN": "<pr#>" }` → returns header + items (uses fields like `EBELP`, `MATNR`, `TXZ01`, `MENGE`, `MEINS`, `LFDAT`, `WERKS`, `EKGRP`, `PREIS`, `WAERS`).
- **SAVE changes** — POST the same array shape back (`[{ HEADER:{BANFN,BSART}, ITEM:[…] }]`) → returns `[{ MSGTXT, NUMBER }]` where success message contains `"saved successfully"` / NUMBER `"200"`.

## Behaviour

### Loading the PR
1. When `ChangePurchaseRequisition` opens with a PR number not in the mock list:
   - Show skeleton while fetching.
   - Look up `findActiveConfig('PR Changes', 'POST')`.
   - POST `{ "BANFN": prNumber }` via `callSapViaProxy`.
   - Parse first array element → hydrate header + items state.
   - If API not configured → fall back to existing cache from PR List (`getCachedLivePR`) so the screen still works.
   - If both fail → "PR Not Found" page.

### Editing
- Header editable: `BSART` (Doc Type).
- Items editable per row: `MATNR`, `TXZ01`, `MENGE`, `MEINS`, `LFDAT` (delivery date), `WERKS`, `EKGRP`, `PREIS`, `WAERS`.
- Add per-row delete (optional — only sends remaining items on save).

### Saving
- Build payload exactly:
  ```json
  [{ "HEADER": { "BANFN": "...", "BSART": "..." },
     "ITEM": [ { "EBELP": 10, "MATNR": "...", ... } ] }]
  ```
- Pre-fetch CSRF token (existing `callSapViaProxy` GET → POST flow used by other write APIs).
- POST via same "PR Changes" config.
- Parse response array — success when any row has `NUMBER === "200"` or `MSGTXT` contains `"saved successfully"`.
- Toast success with the message; toast error otherwise. Refresh the detail (re-call GET) so the user sees persisted state.

## Technical changes

### 1. New file: `src/lib/sapPurchaseRequisitionChange.ts`
Exports:
- `PRChangeItem` / `PRChangeDetail` types (matching the JSON shape).
- `fetchPRDetail(banfn)` → calls `findActiveConfig('PR Changes','POST')`, POSTs `{ BANFN }`, returns parsed `PRChangeDetail`.
- `savePRChanges(detail)` → CSRF-prefetch + POST the `[{ HEADER, ITEM }]` array; returns `{ ok, messages, errorText }`.
- Date helpers (`YYYY-MM-DD` ↔ SAP format if needed).

### 2. Edit `src/pages/InventoryPages.tsx` → `LiveChangePR`
- Accept optional `initialDetail?: PRChangeDetail` and an `onSaved` callback.
- Replace local-only `handleSave` toast with real `savePRChanges` call (loading state, toasts, refresh).
- Replace `items` state with `PRChangeItem[]` so columns show the new fields (`PREIS`, `WAERS`, `LFDAT`).
- Header `BSART` editable; `BANFN` read-only.

### 3. Edit `ChangePurchaseRequisition`
- Add `useEffect` to call `fetchPRDetail(prNumber)` when there's no mock PR.
- Show skeleton while loading.
- If API succeeds → render `<LiveChangePR initialDetail={detail} … />`.
- If API not configured but cache exists → fall back to cache (existing behaviour).
- Otherwise → "PR Not Found".

### Out of scope
- Item add/insert (only edit existing items).
- Changing PR Number / creating new PRs (handled by Create PR flow).
- Mock-PR flow (untouched — still uses existing approve/reject buttons).
