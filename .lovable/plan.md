Plan to adjust Task List UI

1. Remove SAP key prefixes from visible field labels
- Change form labels like `PLNTY - Task List Type` to just `Task List Type`.
- Change table column headers so users see descriptions like `Task List Type`, `Group Counter`, `Usage`, etc., instead of the SAP keys at the top.

2. Align Work Center and Field Combination in the same row
- In the Create Task List form, place:
  - `Identifier for Inspection Point Field Combination`
  - `Work Center`
- side by side in the same grid row with matching widths and spacing.

3. Keep the backend/data field names unchanged internally
- The code will still store values as `PLNTY`, `PLNAL`, `VERWE`, `WERKS`, `STATU`, `KTEXT`, `STRAT`, `SLWBEZ`, and `ARBPL` internally for SAP compatibility.
- Only the visible UI labels/table headings will be cleaned up.