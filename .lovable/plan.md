The latest screenshot shows the app is calling the correct URL, but SAP returns:

```json
{
  "MSGTXT": "Internal error in buffer management for technical objects",
  "NUMBER": "001",
  "STATUS": ""
}
```

Your updated SAP details show the API contract is slightly different from what is currently bound in the app:

- Current app sends `EQTYP`
- Updated endpoint expects `FLTYP`
- Updated payload also includes `LGWID`
- Updated response may be a single object, not always an array
- Updated credentials are different from the ones currently saved in API Settings

Plan:

1. **Update Functional Location creation payload binding**
   - Change the create functional location payload to match the updated SAP IL01 payload:
     ```json
     {
       "FUNCLOC": "PLAN-014",
       "EQART": "9300",
       "START_FROM": "2025-02-14",
       "IWERK": "1710",
       "KTX01": "Sample  Description1",
       "SWERK": "1710",
       "STORT": "YB_1707",
       "BEBER": "YAG",
       "LGWID": "00000000",
       "KOSTL": "17101101",
       "BUKRS": "1710",
       "TPLKZ": "A",
       "FLTYP": "M",
       "TPLMA": "PLAN"
     }
     ```

2. **Update API Settings field mappings**
   - Add `LGWID` to the “Create Functional Location” request fields.
   - Replace `EQTYP` with `FLTYP` for the category field.
   - Keep labels user-friendly in the UI:
     - `FUNCLOC` = Function Location Number
     - `KTX01` = Description
     - `START_FROM` = Start Date
     - `EQART` = Object Type
     - `SWERK` = Maintenance Plant
     - `STORT` = Location
     - `BEBER` = Plant Section
     - `LGWID` = Location/Address ID
     - `KOSTL` = Cost Center
     - `IWERK` = Maintenance Planning Plant
     - `TPLKZ` = Structure Indicator
     - `FLTYP` = Category
     - `TPLMA` = Parent Functional Location

3. **Update Create Functional Location screen**
   - Bind the form’s “Category” value to `FLTYP` instead of `EQTYP`.
   - Add an input for `LGWID`, defaulting to `00000000`.
   - Keep the save action using the active “Create Functional Location” API configuration.

4. **Update response handling**
   - Accept both SAP response formats:
     ```json
     [{ "MSGTXT": "Function Location PLAN-005 created successfully", "NUMBER": "", "STATUS": "TRUE" }]
     ```
     and:
     ```json
     { "MSGTXT": "Function Location PLAN-014 created successfully", "NUMBER": "200" }
     ```
   - Treat `STATUS: "TRUE"`, `NUMBER: "200"`, or message containing `created successfully` as success.
   - Treat SAP messages containing `error`, `failed`, or `Internal error` as failure.

5. **Clarify credentials without hardcoding them**
   - I will not hardcode the SAP credentials into the code.
   - The app will continue to read them from the API Settings Credentials tab.
   - After the change, the saved “Create Functional Location” config should use the updated credentials from your ABAP team.

Technical files to update after approval:

- `src/lib/sapFunctionalLocationCreate.ts`
- `src/pages/CreateFunctionalLocation.tsx`
- `src/pages/SapIntegration.tsx`

No database schema change is required.