# Reverse Indicator Set button (UI only) — Measuring Documents

## What you will see
- A new **Reverse Indicator Set** button next to Create Document and Display Document.
- A tick box at the start of every table row, plus a "select all" tick box in the header (selects the rows currently shown after search/filters).
- The button stays grey until at least one row is ticked, and shows the count, e.g. "Reverse Indicator Set (2)".
- Clicking it asks for confirmation listing the selected document numbers, then shows "SAP API is not connected yet" — nothing is sent to SAP.
- Selection clears when the list reloads.

## Unchanged
- Table columns, search, dropdown filters, auto-load, Create/Display buttons and all SAP calls.

## Technical details
- Only `src/pages/MeasuringDocuments.tsx`: `selected` Set keyed by `measDoc`, shadcn `Checkbox` column, empty-row colSpan 12 → 13, button using the shared `confirmDialog` and an info SweetAlert. A single handler is left as the hook point for the future SAP API.
