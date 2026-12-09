# Measuring Documents: load records on open, remove summary cards

## What changes
- **Summary cards removed:** the "Total" and per-unit count boxes above the search form disappear.
- **Input filter box removed:** the box with Measuring Point From/To, Equipment, Date, Time, Document, Catalog Type, Code Group, Valuation Code and its Clear / Search buttons disappears.
- **Records load automatically:** when the screen opens, it fetches measuring documents from SAP with the filter boxes empty (the same request Search sends today) and shows them straight in the table, like Work Order Actions and Notification Actions.
- **Loading / error / empty:** the table shows "Loading…" while fetching, the SAP error if it fails, or "No measuring documents found in SAP."

## What stays the same
- The search box, Unit / Equipment / Measuring Point dropdowns and Reset.
- The SAP request, field mappings, table columns, Create and Display buttons.

## Technical details
- `src/pages/MeasuringDocuments.tsx` only: delete the Summary Cards block and the SAP search card (filters still sent empty as today) and the now-unused `unitData`; add a one-time `useEffect(() => { void runSearch(); }, [])`; change the "press Search" empty text to a loading message.
