The API Settings test is working because it sends the correct SAP payload with `TPLNR`, `TPLKZ: "A"`, and `START_FROM: "20250214"`. The Create Functional Location screen is close, but it still needs to be aligned with the same working defaults and response handling.

Plan:

1. Update the Create Functional Location screen defaults
   - Set the default Location ID to `PLAN-055` or leave blank for user entry.
   - Set Object Type default to `9300`.
   - Set Structure Indicator default to `A` instead of `YBPM`.
   - Set Start From default to `2025-02-14` in the date picker, which will be sent to SAP as `20250214`.
   - Set Storage Location to `YB_1707`.
   - Set Plant Section to `YAG`.
   - Set Cost Center to `17101101`.
   - Set Parent Location to `PLAN`.
   - Set Description to `Sample  Description1` or keep editable.

2. Ensure the screen sends the exact SAP payload format
   - Continue sending `TPLNR` for functional location number.
   - Continue converting date picker value from `YYYY-MM-DD` to `YYYYMMDD`.
   - Ensure the final payload shape matches:
   ```json
   {
     "TPLNR": "PLAN-055",
     "EQART": "9300",
     "START_FROM": "20250214",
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

3. Bind the SAP response correctly on the screen
   - Treat this response as success even when `STATUS` is empty:
   ```json
   [
     {
       "MSGTXT": "Function Location PLAN-055 created successfully",
       "NUMBER": "200",
       "STATUS": ""
     }
   ]
   ```
   - Show `MSGTXT` in the success toast.
   - Optionally show the latest SAP response on the create screen before navigating, so the user can confirm what SAP returned.

4. Keep API Settings behavior unchanged
   - API Settings already works, so only align its sample response text to include the array format and empty `STATUS`.

5. Verify
   - Run TypeScript build check after changes.

Files to update:
- `src/pages/CreateFunctionalLocation.tsx`
- `src/lib/sapFunctionalLocationCreate.ts`