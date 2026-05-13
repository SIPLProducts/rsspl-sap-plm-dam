## Goal

Add a new **PR Approvals** screen under Purchase Requisitions, matching the reference screenshot (Pending Approvals queue with Reject / Release actions per PR).

## Reference layout

- Breadcrumb: `Procurement / Purchase Requisitions`
- Top-right: "View as" role selector (Approver) — reuse existing role dropdown if present, otherwise omit (already in header).
- Title: **Pending Approvals**, subtitle: `N requisitions awaiting decision`
- Card "Queue" with table columns:
  `PR | Requested By | Plant | Items | Created | Total | Actions(View / Reject / Release)`

## Where it lives

- New route: `/purchase-requisition/approvals`
- New exported component `PRApprovals` in `src/pages/InventoryPages.tsx` (consistent with other PR pages there).
- Sidebar: add a sub-link "PR Approvals" under Purchase Requisition (or add a button on the PR list page to navigate to it). Recommend a header button on the existing PR list page **and** a sidebar entry.

## Data source

Use the same live SAP PR list flow already in place:
- `buildPRListPayload({ WERKS: '1710' }, 'pending')` + `callPRList(config, payload)` from `src/lib/sapPurchaseRequisitionList.ts` to fetch Not-Released PRs.
- Fall back to `mockPurchaseRequisitions` filtered to pending status when SAP config is missing (same pattern the PR list page uses).
- Map fields:
  - PR → `BANFN`
  - Requested By → `AFNAM`
  - Plant → `WERKS`
  - Items → `ItemCount`
  - Created → `BADAT`
  - Total → sum of `MENGE * PREIS` across `Items` (when PREIS available) else `TotalQty`
- Header counter shows `rows.length`.

## Actions

- **View** (eye icon): navigate to existing `/purchase-requisition/:prNumber` change screen (read-only entry point already works).
- **Reject**: optimistic UI — remove row, toast "PR {BANFN} rejected". (No SAP reject endpoint configured today; leave a TODO to wire to a future API config keyword `PR Reject`.)
- **Release**: optimistic UI — remove row, toast "PR {BANFN} released". TODO to wire to future `PR Release` API config (BAPI_REQUISITION_RELEASE pattern).

Both buttons disabled while a request is in-flight; confirm via `AlertDialog` before action.

## UI details (matching screenshot)

- Reuse `PageHeader` + `Card`/`Table` from shadcn.
- Action buttons: outline "Reject" with X icon, primary "Release" with check icon (use existing button variants; primary uses `gradient-primary` to stay on-brand).
- Refresh button (RotateCcw) next to title — same pattern just added on PR list page.
- Empty state: "No requisitions awaiting decision."
- Loading skeletons while fetching.

## Files to change

- `src/pages/InventoryPages.tsx` — add `PRApprovals` component.
- `src/App.tsx` — import + register `/purchase-requisition/approvals` route.
- `src/components/layout/AppSidebar.tsx` — add "PR Approvals" sidebar item under Procurement (icon: `CheckCircle2`).
- (Optional) Add a "Approvals" button on the existing PR list `PageHeader` for quick access.

## Out of scope

- Real SAP release/reject API wiring (no endpoint configured yet — placeholders + toasts only).
- Role-based gating beyond existing demo RBAC; the page will be visible to all roles unless you want me to restrict to APPROVER/ADMIN — say the word and I'll add a guard.
