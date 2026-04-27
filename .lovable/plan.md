I found why this is happening: the API Settings test sends the changed payload correctly, but the Stock Lookup screen builds its own payload from screen filters/defaults. It does not reuse the payload you edited in API Settings.

Plan:

1. Save the latest Stock Lookup test payload
   - When you click Send Request for the Stock Lookup / MB52 API in API Settings, store the exact request body that was sent successfully.
   - Example stored payload:
     ```json
     { "werks": "", "lgort": "171B", "matnr": "", "matart": "" }
     ```

2. Make the Stock Lookup screen use that saved payload
   - Update the Warehouse Stocks / MB52 screen so Refresh SAP starts from the latest saved API Settings payload instead of always using the hardcoded default:
     ```json
     { "werks": "1710", "lgort": "", "matnr": "", "matart": "" }
     ```
   - Then apply any filters selected on the Stock screen only when the user changes them.

3. Keep API Settings and Stock screen in sync
   - If you test `lgort: "171B"` in API Settings, the Stock screen will also request `171B` by default.
   - If you later test `lgort: "171A"`, the Stock screen will update to `171A`.

4. Improve screen feedback
   - Add a small “Current SAP Request” display or status text on the Stock screen so you can see which `werks`, `lgort`, `matnr`, and `matart` are being sent.
   - This will make it clear whether the screen is using the same payload as API Settings.

Technical details:

- Update `src/pages/SapIntegration.tsx` to persist successful Stock Lookup request bodies to localStorage.
- Update `src/lib/sapStockLookup.ts` to expose helpers for loading/saving the latest stock lookup payload.
- Update `src/pages/InventoryPages.tsx` so `StockLookup.loadStockFromSap()` uses the saved payload instead of `DEFAULT_STOCK_LOOKUP_REQUEST` only.
- Keep existing SAP proxy/API config behavior unchanged.