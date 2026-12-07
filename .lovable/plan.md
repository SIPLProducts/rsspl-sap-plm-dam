# Freeze the Work Order Actions table header

## Change
- Give the Work Order Actions table a fixed-height scroll area (about the visible screen height, e.g. 65% of the window, minimum ~320px). The record rows scroll inside it while the column header row stays pinned at the top.
- Sideways scrolling for wide tables keeps working, and the header moves sideways with the columns.
- Columns, filters, selection, actions and SAP data stay the same.

## Technical details
- `src/pages/WorkOrders.tsx` only: today the shared table wrapper (`overflow-auto`, no height) is the scroll parent, so `sticky top-0` on the header never engages. Add a height cap on that wrapper for this table only, e.g. `<CardContent className="p-0 [&>div]:max-h-[65vh] [&>div]:min-h-0">` and drop CardContent's own `overflow-x-auto` (the inner wrapper already scrolls both directions).
- Keep `sticky top-0 z-10 bg-card` on the header; make header cells opaque (`bg-card`) so rows don't show through. The shared Table component is not changed.
- Verify with Playwright: scroll the table body and check that the header stays at the top.
