# PM03 Control Key sets Calculation Key to 0

## What changes
On the Operations tab (Create and Change), choosing PM03 in a line's Control Key dropdown immediately sets that same line's Calculation Key to 0. The user can still change Calculation Key afterwards. Other Control Keys leave Calculation Key alone, and nothing else on the line changes.

## Technical details
- `src/pages/CreateWorkOrder.tsx`, Control Key `<select>` onChange (~line 1370): after updating STEUS, when the value is `PM03`, write `0` to the same row's Calculation Key field (configured operations field with key `CALC_KEY`/`INDET`), through the existing `updateOperation`/`updateConfiguredValue` path, so it goes to SAP exactly like a typed value.
- Display mode is unaffected; no payload mapping changes.
- Add a small test: selecting PM03 on line 1 sets that line's Calculation Key to 0 and leaves line 2 unchanged.
