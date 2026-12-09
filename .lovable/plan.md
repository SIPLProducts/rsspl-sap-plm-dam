# Measuring Documents: load records on open, remove summary cards

## What changes
- **Summary cards removed:** the "Total" and per-unit count boxes above the search form disappear.
- **Records load automatically:** when the screen opens, it fetches measuring documents from SAP with the filter boxes empty (the same request Search sends today) and shows them straight in the table, like Work Order Actions and Notification Actions.
- **Loading / error / empty:** the table shows "Loading…" while fetching, the SAP error if it fails, or "No measuring documents found in SAP."

## What stays the same
- The search box, Unit / Equipment / Measuring Point dropdowns and Reset.
- The SAP filter form (Measuring Point, Equipment, Date, Time, Document, Catalog Type, Code Group, Valuation Code) with Clear and Search, so users can still narrow the results.
- The SAP request, field mappings, table columns, Create and Display buttons.

## Technical details
- `src/pages/MeasuringDocuments.tsx` only: delete the Summary Cards block and the now-unused `unitData`; add a one-time `useEffect(() => { void runSearch(); }, [])`; change the "press Search" empty text to a loading message.
