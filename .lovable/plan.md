# Work Centres: restore previous layout, add SAP search

Bring back the original Work Centres screen design and add only the two SAP inputs plus a Search button. Data still comes live from SAP (no mock records).

## Layout (as before)

1. Page header with Create button.
2. Filter card — the same search box and the three dropdowns (All Plants / All Categories / All Control Keys), with Reset.
   - New: two extra inputs in this card, Work Center (ARBPL) and Plant (WERKS), plus a Search button that calls SAP.
3. Summary cards (Total, Cat A/B/C) — same styling.
4. The three charts (By Category bar, By Plant bar, By Control Key pie) — same styling.
5. One data table with the original columns: Work Centre, Description, Category badge, Plant, Control Key, Capacity, Responsibility, Cost Center.

## Data behaviour

- Rows come from the live "Display Work center" PUT API via the existing `fetchWorkCentersFromSap` helper; nothing else changes in `src/lib/sapWorkCenter.ts`.
- Mapping to the table columns: ARBPL -> Work Centre, KTEXT -> Description, VERWE -> Category, WERKS -> Plant, STEUS -> Control Key, first capacity item's KTEXT/FORKN -> Capacity, VERAN -> Responsibility, item KOSTL -> Cost Center.
- Dropdown options, summary cards and charts are computed from the fetched rows.
- Loading spinner while searching, inline error with Retry on failure, and an empty message before the first search / when SAP returns nothing.

## Removed from current version

- The separate "Search SAP" panel, "Additional SAP Fields" card and the second "Capacity Items" table — only one table remains.

## Technical

- Only `src/pages/WorkCentres.tsx` changes. No API, middleware, or Create Work Centre changes.
