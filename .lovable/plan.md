The API Settings request is working correctly. The Stock Lookup screen needs one more fix so it does not fall back to old/mock/all records and so the screen filters match the request fields.

Plan:

1. Make the Stock Lookup screen use only the live SAP response
   - When the user enters:
     ```json
     {
       "werks": "",
       "lgort": "171B",
       "matnr": "",
       "matart": ""
     }
     ```
     the screen will call SAP with exactly those values.
   - The table will display only the rows returned by SAP for `LGORT = 171B`.
   - If SAP request fails, the screen will show the error instead of replacing the table with mock/all stock data.

2. Remove duplicate/confusing filters for Plant and Storage Location
   - The direct input fields will be treated as the actual SAP selection criteria.
   - The old dropdown filters for Plant and Storage Location will no longer cause all records or mismatched filtering.
   - The visible “Current SAP Request” will show the exact payload being sent.

3. Keep material search separate and clear
   - Material Number input/search will still send `matnr` to SAP when filled.
   - If Material is blank, it will send `matnr: ""`, matching API Settings behavior.

4. Add a small client-side safety filter after SAP returns rows
   - Even though SAP should return filtered data, the screen will additionally filter returned rows by the entered values:
     - if `lgort = 171B`, only rows with `StorageLocation/LGORT = 171B` display
     - if `werks = 1710`, only rows with `Plant/WERKS = 1710` display
   - This prevents unrelated records from appearing if the backend or cached response includes extra rows.

Technical details:

- Update `src/pages/InventoryPages.tsx` in the `StockLookup` component.
- Change `loadStockFromSap()` so the payload is built only from the screen inputs, not merged with older saved payload values that can reintroduce old criteria.
- Remove the `setStockItems(mockStock)` fallback in the catch block for SAP fetch failures.
- Reset old dropdown filter state when a new SAP request succeeds, or remove Plant/Location dropdown filtering from the Stock Lookup UI.
- Keep saving the latest successful payload with `saveLatestStockLookupPayload()` so API Settings and the Stock Lookup screen remain synchronized.