Plan to display Functional Locations from the SAP API configured in API Settings:

1. Add a SAP fetch helper for Functional Locations
   - Create a small helper that finds and calls the active `Get Functional Locations` API configuration.
   - Use the existing proxy flow and credentials from API Settings.
   - Keep it as a GET request.

2. Normalize SAP response into the screen’s table format
   - Support common SAP OData response shapes, including:
     - `{ d: { results: [...] } }`
     - `{ value: [...] }`
     - a direct array response
   - Map SAP fields into the current UI model:
     - Functional location ID → `LocationId`
     - Description → `Description`
     - Object type → `ObjectType`
     - Category / type → `Category`
     - Maintenance plant → `MaintenancePlant`
     - Planning plant → `PlanningPlant`
     - Cost center → `CostCenter`
     - Parent location → `ParentLocation`
   - Leave latitude/longitude/altitude blank if SAP does not provide them.

3. Update the Functional Locations screen
   - Load data from SAP when the page opens.
   - Replace the current mock-only table/charts with the fetched SAP records.
   - Add loading state while fetching.
   - Add Refresh button to manually reload from SAP.
   - Show a clear error toast if no active API config is found or SAP returns an error.
   - Keep the existing filters, charts, and table behavior working with SAP data.

4. Keep safe fallback behavior
   - If SAP data cannot be loaded, keep the screen usable and show the existing mock/demo records instead of a blank page.

Technical files to update:
- `src/lib/sapFunctionalLocations.ts` or equivalent helper file
- `src/pages/FunctionalLocations.tsx`

No database schema change is required because API Settings already stores the SAP config.