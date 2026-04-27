Plan:

1. Fix why Material Type results disappear on the Stock Lookup screen
   - The API Settings test can return correct data for `matart`, but the SAP rows may not include the Material Type field back in the response.
   - The screen currently does a second safety filter after SAP returns data. For Material Type, if the returned row has blank `MaterialType`, the screen removes it even though SAP already filtered it correctly.
   - Update this logic so Material Type is only checked on the screen when the returned row actually contains a Material Type value. If SAP returns no Material Type field, trust the SAP API response for the `matart` request.

2. Keep Plant and Storage Location strict
   - Continue strict screen-side filtering for Plant and Storage Location because SAP returns `WERKS` and `LGORT`, so those values can be verified safely.
   - Material Number will also remain strict when SAP returns material numbers.

3. Prevent old dropdown filters from hiding new API results
   - When clicking Display Stock, reset the local “All Types / Material Type dropdown” filter to `all` so an old selection does not hide the freshly returned SAP results.
   - Keep the SAP Material Type input as the main field for API payload `matart`.

4. Improve clarity in the UI
   - Rename/clarify the input placeholder to show it is the SAP Material Type request field, for example: `SAP Material Type e.g. ROH`.
   - Keep the “Current SAP Request” panel so you can confirm `matart` is being sent.

Technical details:

- Modify `src/pages/InventoryPages.tsx` in `StockLookup`:
  - Change Material Type post-filter from requiring an exact match even when the row has no type:
    ```ts
    const matchesType = !requestPayload.matart || row.MaterialType?.toUpperCase() === requestPayload.matart.toUpperCase();
    ```
  - To only enforce if the response row includes Material Type:
    ```ts
    const rowMaterialType = row.MaterialType?.trim().toUpperCase();
    const matchesType = !requestPayload.matart || !rowMaterialType || rowMaterialType === requestPayload.matart.toUpperCase();
    ```
  - Reset local table dropdown filters before/after fetch so previous selections do not hide results:
    ```ts
    setMatTypeFilter('all');
    setMatGroupFilter('all');
    setStockTypeFilter('all');
    ```

Expected result:
- Enter only Material Type and click Display Stock.
- Payload sends `matart` correctly.
- If SAP returns matching data without a Material Type column, the screen still displays those records instead of showing “No materials found.”
- Plant and Storage Location searches remain restricted to only the entered values.