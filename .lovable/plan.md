Plan to bind Create Task List with your working SAP API

1. Add a Create Task List SAP helper
- Add a new helper for Task List creation using your exact working default payload:
  - `PLNTY: "A"`
  - `PLNAL: "1"`
  - `VERWE: "4"`
  - `WERKS: "1710"`
  - `STATU: "4"`
  - `KTEXT: "TESTREE"`
  - `STRAT: "EAM_02"`
  - `SLWBEZ: "300"`
  - `ARBPL: "RES-0100"`
- Normalize/trim values before sending.
- Parse response messages like `General task list 199 created successfully`.
- Extract created task list number `199` for success display and table update.

2. Bind API Settings
- Detect API configs named like `Create Task List` / `Create Tasklist` / `Task List Create`.
- When editing/testing that config, load your working payload as the request body.
- On successful API test response with `STATUS: TRUE` or `NUMBER: 200`, save that payload as the working Create Task List template.
- Use the same business-response parsing so API Settings treats this response as success:
```json
[
  {
    "MSGTXT": "General task list 199 created successfully",
    "NUMBER": "200",
    "STATUS": "TRUE"
  }
]
```

3. Bind Create Task List screen
- Convert the Task List create form inputs into controlled state.
- Prefill the form from the saved API Settings template, falling back to your working payload.
- On Save, capture the latest UI values at click-time and build the SAP request using internal keys:
```json
{
  "PLNTY": "A",
  "PLNAL": "1",
  "VERWE": "4",
  "WERKS": "1710",
  "STATU": "4",
  "KTEXT": "TESTREE",
  "STRAT": "EAM_02",
  "SLWBEZ": "300",
  "ARBPL": "RES-0100"
}
```
- Find the active POST Create Task List API config from API Settings.
- Pre-fetch CSRF token using GET, then send POST through the existing SAP proxy.
- Add retry for temporary network/server failures.

4. Update success behavior
- Show the SAP success message directly, for example: `General task list 199 created successfully`.
- Add the newly created task list to local storage and show it at the top of the Task Lists table immediately.
- Navigate back to `/task-lists` after success.

5. Keep UI labels clean
- Keep visible labels as user-friendly names only, without SAP key prefixes.
- Keep internal payload keys as SAP field names for API compatibility.

Files to update
- New: `src/lib/sapTaskListCreate.ts`
- Update: `src/pages/SapIntegration.tsx`
- Update: `src/pages/PlanningPages.tsx`
- Update mock/table handling only as needed for immediate display.