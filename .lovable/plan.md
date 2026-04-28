Plan to update Task Lists

1. Update the Task List data model
- Add the SAP fields you listed to the `TaskList` type:
  - `PLNTY` Task List Type
  - `PLNAL` Group Counter
  - `VERWE` Task List Usage
  - `WERKS` Plant
  - `STATU` Status
  - `KTEXT` Routing Description
  - `STRAT` Maintenance Strategy
  - `SLWBEZ` Identifier for Inspection Point Field Combination
  - `ARBPL` Work Center
- Keep compatibility with the existing task list mock structure where useful, but show the new SAP field names in the UI.

2. Update sample Task List table data
- Replace or extend the current mock task list record so the list table has values for all requested SAP fields.
- Use realistic default sample values such as `PLNTY: A`, `PLNAL: 01`, `VERWE: 4`, `WERKS: 1710`, `STATU: 4`, `ARBPL: 10000191` unless you provide different defaults later.

3. Update the Task Lists table
- Change the `/task-lists` table columns to show the requested fields instead of the older generic columns.
- Proposed columns:
  - PLNTY / Task List Type
  - PLNAL / Group Counter
  - VERWE / Usage
  - WERKS / Plant
  - STATU / Status
  - KTEXT / Routing Description
  - STRAT / Maintenance Strategy
  - SLWBEZ / Inspection Point Field Combination
  - ARBPL / Work Center
- Use horizontal scrolling if needed so all columns are visible on smaller screens.

4. Update the Create Task List form
- Replace the current fields with inputs/selects for exactly the requested SAP fields.
- Use labels that show both code and description, for example: `PLNTY - Task List Type`.
- Keep Save and Cancel behavior consistent with the current mock flow.

Technical notes
- Primary files to edit:
  - `src/types/sap.ts`
  - `src/data/mockData.ts`
  - `src/pages/PlanningPages.tsx`
- No backend/database change is required for this request because the current Task List page is mock/static UI only.
- No changes will be made to SAP notification/work order logic.