# Breakdown order type: required Malfunction start and Breakdown

## What changes (Work Order Create and Change; Display untouched)
- When **Order Type = ZM02 – RSPL-Breakdown Maintenance Order** is selected:
  - **Malf.Start** (date), its **Time**, and **Breakdown** get a red required star in the Malfnctn data card.
  - Malf.Start and Time are filled automatically with the current date and time at the moment ZM02 is chosen, but only if they are empty (an existing value is never overwritten). Both stay editable.
  - Save is blocked with a clear message if Malf.Start, Time are empty or Breakdown is not ticked.
- For any other Order Type, these three fields behave exactly as today (optional, no auto-fill).
- Values are sent to SAP through the existing field keys (AUSVN/STRMLFNDATE, AUZTV/STRMLFNTIME, MSAUS/BREAKDOWN); no new keys and no other mapping change.

## Technical details
- `src/pages/CreateWorkOrder.tsx`:
  - `isBreakdownOrderType = form.OrderType.trim().toUpperCase() === 'ZM02'`.
  - In the AUART update handler (user pick only), when ZM02 and not Display: fill the malfunction start date (`YYYYMMDD`) and time (`HH:MM:SS`) through the same update path the boxes use when edited, if blank.
  - Render a required marker on the Malf.Start / Time / Breakdown slots when `isBreakdownOrderType`.
  - `handleSave`: before building the payload, when `isBreakdownOrderType`, check the three current values and `toast.error(...)` + return if any is missing.
- Small helper `src/lib/workOrderBreakdownRequirements.ts` (pure: given order type + values returns missing labels) with a test covering ZM02 missing/complete and a non-ZM02 type.
