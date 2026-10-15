# Work Order screen — SAP Central Header layout

Redesign only how Create/Change Work Order looks. Every field, API call, request body, lookup (Equipment Enter, Work Center Enter), and all four action buttons stay the same.

## What changes (matching your screenshots)

**Top strip**
- Order: order type + order number + short text in one row, with Sys.Status underneath (read-only, from live SAP data).

**Tabs** (same order as SAP): HeaderData, Operations, Components, Costs, Partner, Objects, Additional Data, Location, Planning, Control.

**HeaderData tab**
- **Person responsible** box, split into two columns:
  - Left: PlannerGrp [group] / [plant] + name text; Mn.wk.ctr [work center] / [plant] + name text; Person respons. [number] + name.
  - Right: Notifctn, Costs + currency (INR shown from SAP), PMActType + description, SystCond., Address.
- **Dates** box: Bsc start | Priority on row 1, Basic fin. | Revision on row 2.
- **Reference object** box: Func. Loc., Equipment, Assembly — each with its description text shown beside the field (from SAP/lookup, not typed in).
- **Small inner tabs**: Malfnctn data, Damage, Notif. dates.
  - Malfnctn data: Malf.Start [date][time] | Breakdown checkbox; MalfEnd [date][time] | Breakdown dur. [value][unit].
- **First operation** box, three columns: Operation | Calc. key; WkCtr/Plnt [ctr] / [plant] | Ctrl key | Acty Type | PRT; Work durtn [value][unit] | Number | Oprtn dur. [value][unit] | Comp.; Person. no + name.

**Other tabs** keep their current boxes, restyled the same way (label beside field, tidy columns).

## Look and feel
- Labels sit directly left of their fields in compact rows, like SAP, with clean modern boxes (light panel, thin border, rounded corners, soft header strip).
- Responsive: two/three columns on desktop, two on tablet, single column on phone with labels still beside fields where width allows (stacked only on very narrow screens).
- Fields with no matching SAP key stay blank and read-only, as today. No sample or default values added.

## Not changing
- Field mapping, request bodies, Save/Create, Release, Technical/Business Completion, Cancel Business Completion, list screen.

## Technical section
- `src/components/work-orders/workOrderPresentation.ts`: extend slots with layout metadata (column, row, paired "companion" aliases such as plant/unit/text, e.g. INGPR + IWERK, VAPLZ + VAWRK, AUSVN + AUZTV, ARBEI + ARBEIH/MAUEH-style unit keys) and add inner malfunction sub-tabs (Damage, Notif. dates sections; empty read-only when no keys).
- `src/pages/CreateWorkOrder.tsx`: new `renderSapRow` that renders a label plus 1–3 inputs inline using existing `renderHeaderField`/configured value handlers; new top Order/Sys.Status strip; inner Tabs for Malfnctn data. Existing handlers, guards, and fetch logic untouched.
- Styles scoped in the existing work-order CSS (grid `grid-template-columns: max-content 1fr` per row, breakpoints at 1024/640px), semantic tokens only.
- Update `WorkOrderPresentation` tests for new section/row structure; keep all action/API tests passing; browser-check desktop and mobile.
