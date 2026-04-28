Plan to restore the old Task List create fields and keep the API working

1. Revert the visible Create Task List form fields
- Remove the newly added SAP-key-style visible fields from the form layout where they are not wanted.
- Bring back the old user-facing fields, including date-related fields such as Created Date/Date, plus the previous business labels like Planning Plant, Work Center, Usage, Status, Maintenance Strategy, Inspection Point/Field Combination, and Description.
- Keep Work Center and Field Combination aligned in the same row with the existing responsive grid.

2. Keep SAP API mapping internally
- Do not show SAP keys like `PLNTY`, `PLNAL`, `VERWE`, `WERKS`, `STATU`, `KTEXT`, `STRAT`, `SLWBEZ`, `ARBPL` on top of fields.
- Map the restored old fields to the required SAP payload internally:
```json
{
  "PLNTY": "A",
  "PLNAL": "1",
  "VERWE": "Usage field",
  "WERKS": "Planning Plant field",
  "STATU": "Status field",
  "KTEXT": "Description field",
  "STRAT": "Maintenance Strategy field",
  "SLWBEZ": "Field Combination field",
  "ARBPL": "Work Center field"
}
```
- Keep defaults from your working payload where the old form does not have a direct input, for example `PLNTY: A` and `PLNAL: 1`.

3. Preserve Create Task List API integration
- Keep the current API Settings binding and Create Task List POST behavior.
- Continue using the active Create Task List API config.
- Continue sending the verified SAP payload structure.
- Continue parsing success responses like `General task list 199 created successfully` and adding the new task list to the table.

4. Update table/display only if needed
- Keep the Task Lists table user-friendly.
- If the table currently shows too many SAP-key columns, adjust headers back to old-style labels while still displaying the created SAP values correctly.

Files to update
- `src/pages/PlanningPages.tsx`

Technical note
- No backend/database change is needed. This is a UI/form mapping adjustment only.