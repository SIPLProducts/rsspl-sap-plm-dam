The Stock Lookup screen still uses filter dropdown behavior, so it is not ideal for your requirement. You need direct input fields that send exactly what you enter, like API Settings does.

Plan:

1. Change Stock Lookup selection fields to direct request inputs
   - Replace/adjust the current Plant and Storage Location dropdown behavior so you can enter values directly:
     - Plant: `1710`
     - Storage Location: `171B`
     - Material: optional
     - Material Type: optional

2. Send exactly those values to SAP
   - When you click Refresh SAP / Display Stock, the request will be built directly from the screen fields:
     ```json
     {
       "werks": "1710",
       "lgort": "171B",
       "matnr": "",
       "matart": ""
     }
     ```
   - If only Plant is entered, it sends plant-related data.
   - If Storage Location is entered, it sends location-related data.

3. Keep API Settings payload as default
   - If you test a payload in API Settings, the Stock Lookup screen will prefill from that latest payload.
   - After that, whatever you type on the Stock Lookup screen takes priority.

4. Make the request visible
   - Keep the “Current SAP Request” display so you can confirm what is being sent.
   - Add/update button label to make it clear this is fetching from SAP based on the entered criteria.

Technical details:

- Update `src/pages/InventoryPages.tsx` StockLookup state to use editable request fields instead of relying only on dropdown filter state.
- Use `loadLatestStockLookupPayload()` to initialize the fields.
- On fetch, call `fetchStockLookupFromSap()` with the exact field values.
- Save the successful request with `saveLatestStockLookupPayload()` so the screen and API Settings stay synchronized.