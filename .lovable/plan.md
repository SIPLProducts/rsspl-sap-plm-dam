Plan to bind your latest Create Functional Location API contract:

1. Update the request sample used in API Settings
   - Set the sample payload to exactly match your latest request:
     - `FUNCLOC`: `PLAN-014`
     - `EQART`: `9300`
     - `START_FROM`: `2025-02-14`
     - `IWERK`: `1710`
     - `KTX01`: `Sample  Description1`
     - `SWERK`: `1710`
     - `STORT`: `YB_1707`
     - `BEBER`: `YAG`
     - `LGWID`: `00000000`
     - `KOSTL`: `17101101`
     - `BUKRS`: `1710`
     - `TPLKZ`: `YBPM`
     - `FLTYP`: `M`
     - `TPLMA`: `PLAN`

2. Update the response sample format
   - Change the sample response from an array to the exact object format you provided:
     ```json
     {
       "MSGTXT": "Function Location PLAN-014 created successfully",
       "NUMBER": "200"
     }
     ```

3. Update the Functional Location creation screen defaults
   - Default Structure Indicator / `TPLKZ` to `YBPM` instead of `A`.
   - Keep Functional Location Category / `FLTYP` as `M`.
   - Keep Location/Address ID / `LGWID` as `00000000`.
   - Ensure Save sends these values with the same SAP keys as your payload.

4. Keep flexible response handling
   - Continue treating this as success when `NUMBER` is `200`.
   - Also keep support for the previous response style so older SAP responses still work.

Technical files to update:
- `src/lib/sapFunctionalLocationCreate.ts`
- `src/pages/CreateFunctionalLocation.tsx`
- `src/pages/SapIntegration.tsx`

No database change is required.