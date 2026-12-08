# Fix: new Component lines sent as CHANGE instead of CREATE

## Why it happens
On Save in Change mode, the app decides each component's action by checking whether that line already exists in SAP. But it checks against the screen's current working copy of the order, which already contains the line you just added. So the new line (e.g. item 0020) looks "already in SAP" and gets CHANGE.

## Fix
- Compare against the order exactly as SAP returned it when it was opened (the original fetched record), not the screen's working copy.
- Result per component line:
  - Added on screen, not in the original SAP record -> CREATE
  - In SAP and edited -> CHANGE
  - In SAP and removed on screen -> DELETE
  - In SAP and untouched -> blank
- Same correction applied to Operations (OP_ACT), which share the same check.
- No other request fields, settings or screens change.

## Technical details
- `src/pages/CreateWorkOrder.tsx` (~line 803): pass the original fetched `liveDetails` as `SapResponse` to the Change builder instead of `configuredPayload` (ConfiguredPayload still passed separately for template values).
- `src/lib/sapWorkOrderChange.ts` `liveRows()`: read live rows only from `SapResponse`; do not fall back to `ConfiguredPayload` when SapResponse has the array.
- Readback verification (`verifyChangeWorkOrderApplied`) unchanged.
- Test: existing item 0010 + newly added item 0020 -> 0010 blank/CHANGE as edited, 0020 CREATE; removed live item -> DELETE.
