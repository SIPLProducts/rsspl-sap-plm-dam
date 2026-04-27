Plan:

1. Stop loading records automatically on page open
   - The Stock Lookup screen will initially show an empty table/message such as “Enter Plant or Storage Location and click Display Stock.”
   - It will not call SAP automatically on page load and will not show all/mock records initially.

2. Fetch by exactly the entered criteria
   - If Plant is entered, send only that plant-related request, for example:
     ```json
     { "werks": "1710", "lgort": "", "matnr": "", "matart": "" }
     ```
   - If Storage Location is entered, send only that location-related request, for example:
     ```json
     { "werks": "", "lgort": "171C", "matnr": "", "matart": "" }
     ```
   - If both Plant and Storage Location are entered, send both and show only matching rows.

3. Keep results restricted to the entered values
   - After SAP returns data, apply a safety filter before displaying:
     - Plant input `1710` means only rows with `WERKS/Plant = 1710` display.
     - Storage Location input `171C` means only rows with `LGORT/StorageLocation = 171C` display.
   - This ensures unrelated records never appear on the screen.

4. Improve empty/error behavior
   - If the user clicks Display Stock without Plant, Storage Location, Material, or Material Type, show a clear warning instead of fetching all records.
   - If SAP returns no rows for `171C`, show “No materials found for this selection.”
   - If the SAP request fails, keep the table empty and show the error message; do not show mock/all records.

Technical details:

- Update `src/pages/InventoryPages.tsx` in the `StockLookup` component.
- Remove the initial `useEffect(() => loadStockFromSap(), [])` auto-fetch.
- Build request payload directly from current input fields only:
  ```ts
  {
    werks: requestPlant.trim(),
    lgort: requestLocation.trim(),
    matnr: search.trim(),
    matart: requestMaterialType.trim()
  }
  ```
- Add a guard before calling SAP so at least one input field is required.
- Keep the “Current SAP Request” display so you can verify exactly what is being sent.