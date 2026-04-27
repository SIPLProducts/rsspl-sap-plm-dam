Plan:

1. Remove the unwanted default Plant value from Stock Lookup
   - The screen is still sending `werks: "1710"` when you enter only Material Type.
   - The network request shows this payload from the Stock Lookup screen:
     ```json
     { "werks": "1710", "lgort": "", "matnr": "", "matart": "31" }
     ```
   - API Settings works because you are testing with Plant blank:
     ```json
     { "werks": "", "lgort": "", "matnr": "", "matart": "31" }
     ```
   - Update Stock Lookup so Plant is blank by default and only sends Plant when you actually type it.

2. Fix saved payload normalization
   - Current helper logic can re-add default Plant `1710` when a saved payload does not include `werks`.
   - Change this so missing/blank `werks` stays blank.
   - This prevents old/default plant values from being silently added back into Material Type searches.

3. Make Display Stock send exactly what is typed now
   - Material Type-only search must send:
     ```json
     { "werks": "", "lgort": "", "matnr": "", "matart": "31" }
     ```
   - Plant search must send Plant only when the Plant input has a value.
   - Location search must send Location only when the Location input has a value.

4. Improve SAP error visibility
   - If SAP returns an HTML error page, extract the readable SAP message when possible.
   - Example: show `The material type 31 does not exist` instead of a large HTML error.

Technical details:

- Modify `src/lib/sapStockLookup.ts`:
  - Change default payload from:
    ```ts
    werks: '1710'
    ```
    to:
    ```ts
    werks: ''
    ```
  - Change `normalizeStockLookupRequest` so it does not add default `1710` when `werks` is missing.
  - Add small error cleanup for SAP HTML response bodies if needed.

- Modify `src/pages/InventoryPages.tsx`:
  - Keep building request payload directly from input values only.
  - Ensure reset clears Plant, Location, Material Number, and Material Type.
  - Keep the “Current SAP Request” display so you can confirm Plant remains blank when only Material Type is entered.

Expected result:
- If you enter only Material Type `31`, Stock Lookup sends `werks` blank and `matart: "31"`, same as API Settings.
- If API Settings returns records for that payload, the Stock Lookup screen will display those same records.
- Plant and Storage Location searches continue to work exactly as before.