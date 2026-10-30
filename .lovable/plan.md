## Put the two Work Orders search boxes in one row

On the Work Orders list page, place the SAP order-number box (with Get from SAP button) and the "Search by order number or description" box side by side in a single row.

- Left half: SAP work order number box with a small "#" icon inside, plus the Get from SAP button beside it.
- Right half: the description search box with its magnifier icon.
- Both boxes same height, matching rounded style; small labels above each ("Load from SAP", "Filter list").
- On phones, the two stack into one column.
- The filter dropdowns row below stays unchanged.

No change to how loading from SAP or filtering works.

### Technical
Edit only the search block (~lines 335-357) in `src/pages/WorkOrders.tsx`: wrap in `grid grid-cols-1 md:grid-cols-2 gap-3`, keep existing handlers/state.
