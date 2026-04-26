I’ll add support for the Functional Location update/change API in API Settings using your exact working structure.

What will be changed:

1. Add a dedicated Change Functional Location SAP helper
- Create a new utility for the update payload:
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
- Normalize test payloads so API Settings always sends the `CHANGE` wrapper with `FUNCLOC` and the exact field names.
- Keep `START_FROM` in `YYYY-MM-DD` format for this update API, matching your payload.

2. Bind the response format
- Parse this response correctly:
```json
{
  "MSGTXT": "Function Location PLAN-014 updated successfully.",
  "NUMBER": "200"
}
```
- Treat it as success when `NUMBER` is `200` or the message contains `updated successfully`.
- Show the SAP `MSGTXT` message in the success toast and test response area.

3. Add API Settings mapping
- Add field mappings for Change Functional Location:
  - Functional Location Number -> `FUNCLOC`
  - Object Type -> `EQART`
  - Start From -> `START_FROM`
  - Maintenance Planning Plant -> `IWERK`
  - Description -> `KTX01`
  - Planning Plant -> `SWERK`
  - Storage Location -> `STORT`
  - Plant Section -> `BEBER`
  - Location/Address ID -> `LGWID`
  - Cost Center -> `KOSTL`
  - Company Code -> `BUKRS`
  - Structure Indicator -> `TPLKZ`
  - Category -> `FLTYP`
  - Parent Functional Location -> `TPLMA`

4. Add or auto-seed the API configuration
- Add a default “Change Functional Location” config in API Settings.
- Use POST by default, following the other SAP change APIs already implemented.
- Make the Edit/Test screen load your sample request automatically when this config is opened.

5. Save successful working payload for reuse
- When the API Settings test succeeds, store the working Change Functional Location payload in local storage, following the existing pattern used for Change Equipment and Change Work Order.

Technical files to update:
- `src/lib/sapFunctionalLocationChange.ts` — new helper for payload normalization, API call, and response parsing.
- `src/pages/SapIntegration.tsx` — add config detection, field mappings, test-body binding, request normalization, response parsing, and default config seeding.

Validation:
- Run the TypeScript check after implementation to confirm the new imports and mappings compile cleanly.