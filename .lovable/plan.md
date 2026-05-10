## Goal
Wire the **PR List** page (ME53N) to the live SAP **"PR List"** API for browsing all PRs, and use the **"Pending PR"** API to drive the *Pending Approval* summary card. Both APIs are POST + already configured in API Settings.

## Request payload (sent to both APIs)
Base body — PR List sends release flags empty, Pending PR sends `PR_NREL: "X"`:
```
{ "WERKS":"1710", "EKGRP":"", "BANFN":"", "AFNAM":"", "MATNR":"", "MATKL":"",
  "BLART":"VNB", "EEIND":"", "FRGDT":"",
  "PR_REL":"", "PR_NREL":"", "PR_CPO":"", "PR_NCPO":"", "PR_CREATED":"", "EF":"" }
```
Filters from the UI populate the matching keys (Plant→`WERKS`, Purch.Group→`EKGRP`, PR#→`BANFN`, Material→`MATNR`, Material Group→`MATKL`, Doc Type→`BLART`).

- **PR List call** → `PR_REL:"X"` + `PR_NREL:"X"` + `PR_CREATED:"X"` empty (server default returns all). Default we'll send `PR_CREATED:"X"` so the *List of PR Created* feed populates the table.
- **Pending PR call** → `PR_NREL:"X"` (List of PRs not released).

## Response → table mapping
Each response row becomes a list entry:
| UI column | SAP field |
|---|---|
| PR Number | `BANFN` |
| Item | `BNFPO` |
| Description | `TXZ01` |
| Material | `MATNR` |
| Material Group | `MATKL` |
| Qty | `MENGE` `MEINS` |
| Plant | `WERKS` |
| Purch. Group | `EKGRP` |
| Doc Type | `BSART` |
| Delivery Date | `EEIND` (YYYYMMDD → `YYYY-MM-DD`) |
| Created Date | `BADAT` |
| Release Date | `FRGDT` |
| Release Status | derived from `FRGKZ` (`2`=Released, blank=Not Released) + `EBELN_PO` (PO converted) |
| Requester | `AFNAM` |
| PO Number | `EBELN_PO` |
| Status badge | Released / Not Released / Converted to PO |

PRs are grouped by `BANFN` so multiple `BNFPO` items collapse into a single row with item count + summed value (`MENGE × ?` — no price field returned, so Value column is hidden when running live).

## Technical changes

1. **New** `src/lib/sapPurchaseRequisitionList.ts`
   - `buildPRListPayload(filters, mode)` where `mode ∈ 'all' | 'pending'`.
   - `parsePRListResponse(body)` → array of normalised PR row objects (grouped by `BANFN`, with nested items).
   - `callPRList(config, payload)` and `callPendingPR(config, payload)` — both wrap `callSapViaProxy` forcing `POST`.
   - Date formatter for `YYYYMMDD` and ISO date strings.

2. **Edit** `src/pages/InventoryPages.tsx` → `PurchaseRequisitionPage`
   - Add state: `liveRows`, `loading`, `error`, `pendingCount`, `usingLive` flag.
   - On mount + when filter values change (debounced 400 ms): 
     - `findActiveConfig('PR List','POST')` — if found, call live API; else fall back to `mockPurchaseRequisitions`.
     - Fire `Pending PR` call once (independent of filters) to populate the *Pending Approval* card count.
   - Replace `mockPurchaseRequisitions` source for table + charts with `liveRows` (or mock fallback).
   - Show toast on API errors but keep table usable with cached/mock data.
   - Loading skeleton in table while fetching.
   - Add a small "Live SAP" / "Mock" indicator chip beside the page title.

3. **No changes** to Create PR flow, API Settings page, sidebar, or DB.

## API name lookup
`findActiveConfig` keyword strategy:
- PR List → tries `'PR List'` then `'PR'`.
- Pending PR → tries `'Pending PR'` then `'Pending'`.
Both require `method = 'POST'` and `Status = 'Active'`.

## Out of scope
- Pagination / server-side paging (response volume small per WERKS).
- Editing live PRs from the list — Change PR still uses mock until that API is provided.
