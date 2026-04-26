I found why the Create Functional Location API Settings test is not taking your payload exactly.

The current code normalizes the request body before sending it. In `src/lib/sapFunctionalLocationCreate.ts`, it always outputs `FUNCLOC` for the functional location number. Your payload uses `TPLNR`:

```json
{
  "TPLNR": "PLAN-014"
}
```

So the app is converting/expecting the functional location ID as `FUNCLOC`, while your SAP payload format uses `TPLNR`. Also, the sample payload in API Settings currently uses `FUNCLOC` and date format `2025-02-14`, while your working payload uses `TPLNR` and `20250214`.

Plan to fix it:

1. Update the Create Functional Location sample payload
   - Change the API Settings default test body to match your exact payload:
   ```json
   {
     "TPLNR": "PLAN-014",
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

2. Fix the normalizer
   - Make `normalizeCreateFunctionalLocationPayload()` send `TPLNR`, not `FUNCLOC`.
   - Still accept old `FUNCLOC` input as a fallback, so existing forms do not break:
   ```ts
   TPLNR: text(source.TPLNR ?? source.FUNCLOC)
   ```

3. Fix field mappings in API Settings
   - Change the first field from `FUNCLOC` to `TPLNR` so the generated payload and field list match SAP.
   - Keep the UI label as “Function Location Number”.

4. Fix the Create Functional Location page
   - The form can still use `locationId` internally, but the payload sent to SAP should use `TPLNR`.
   - Ensure the date is formatted as `YYYYMMDD` before sending, because your SAP payload uses `20250214`, not `2025-02-14`.

5. Verify after implementation
   - Run TypeScript/build check.
   - Confirm API Settings “Send Request” shows/sends the corrected `TPLNR` payload.

Files to update:
- `src/lib/sapFunctionalLocationCreate.ts`
- `src/pages/SapIntegration.tsx`
- `src/pages/CreateFunctionalLocation.tsx`