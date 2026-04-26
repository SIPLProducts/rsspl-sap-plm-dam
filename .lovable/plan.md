I’ll wire the Functional Locations list to open an edit screen when clicking a Location ID, then save changes through the same Change Functional Location payload/response binding used in API Settings.

Changes to implement:

1. Add edit route
- Add route support for:
```text
/functional-locations/:locationId
```
- Reuse the existing `CreateFunctionalLocation` page in edit mode.

2. Make Location ID clickable
- In the Functional Locations table, clicking the Location ID will navigate to the edit screen.
- The selected row data will be passed to the edit screen so the form opens with saved/list data already filled.

3. Bind saved functional-location data into the edit form
- Detect edit mode from the URL location id.
- Pre-fill the form from the selected row:
  - `FUNCLOC` / Location ID
  - `EQART`
  - `START_FROM`
  - `IWERK`
  - `KTX01`
  - `SWERK`
  - `STORT`
  - `BEBER`
  - `LGWID`
  - `KOSTL`
  - `BUKRS`
  - `TPLKZ`
  - `FLTYP`
  - `TPLMA`
- If row data is incomplete, use the same working default values from your sample payload where needed.

4. Save edit using Change Functional Location API
- In edit mode, Save will call the active “Change Functional Location” API config.
- Payload will match your API Settings request exactly:
```json
{
  "CHANGE": {
    "FUNCLOC": "PLAN-014",
    "EQART": "9300",
    "START_FROM": "2025-02-18",
    "IWERK": "1710",
    "KTX01": "Sample TEST",
    "SWERK": "1710",
    "STORT": "YB_1707",
    "BEBER": "YAG",
    "LGWID": "",
    "KOSTL": "17101101",
    "BUKRS": "1710",
    "TPLKZ": "A",
    "FLTYP": "M",
    "TPLMA": "PLAN"
  }
}
```
- In create mode, the page will continue using the Create Functional Location API with `TPLNR` and `START_FROM` formatted as `YYYYMMDD`.

5. Bind update response
- Parse the Change Functional Location response:
```json
{
  "MSGTXT": "Function Location PLAN-014 updated successfully.",
  "NUMBER": "200"
}
```
- Treat `NUMBER: "200"` or `updated successfully` as success.
- Show `MSGTXT` in the success toast and navigate back to Functional Locations.

Technical files to update:
- `src/App.tsx`
- `src/pages/FunctionalLocations.tsx`
- `src/pages/CreateFunctionalLocation.tsx`
- Possibly `src/types/sap.ts` and `src/lib/sapFunctionalLocations.ts` to carry extra SAP fields from list data into the edit form.

Validation:
- Run TypeScript check after changes to confirm routes, imports, and payload mappings compile cleanly.