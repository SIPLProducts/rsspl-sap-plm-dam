Plan to fix Change Equipment SAP connectivity

What will change

1. Add a shared Change Equipment API helper
- Create a reusable helper for Change Equipment requests, similar to the existing Change Notification helper.
- Both screens will use the same helper:
  - SAP API Settings > Test API
  - Equipment edit screen > Save
- This prevents the edit screen from sending a different request than the working API test.

2. Use your required payload format for Change Equipment
- The edit screen will send the SAP body in this exact structure:
```text
{
  "CHANGE": {
    "EQUNR": "10000065",
    "EQTYP": "M",
    "EQART": "9300",
    "IWERK": "1710",
    "KTX01": "Sample Equipment Description1",
    "SWERK": "1710",
    "PMLOC": "YB_1707",
    "KOSTL": "17101101",
    "BUKRS": "1710"
  }
}
```
- Map the UI fields as follows:
  - Equipment Number -> `EQUNR`
  - Category -> `EQTYP`
  - Object Type -> `EQART`
  - Planning Plant -> `IWERK`
  - Description -> `KTX01`
  - Maintenance Plant -> `SWERK`
  - Storage Location -> `PMLOC`
  - Cost Centre -> `KOSTL`
  - Company Code -> `BUKRS`
- Add Company Code (`BUKRS`) to the edit form, defaulting from SAP row if available, otherwise using the plant/default value.

3. Fix SAP API Settings test body for Change Equipment
- Detect API configs named like `Change Equipment`.
- Pre-fill the Test API request body with your working `CHANGE` payload.
- When the test succeeds, save that successful body as a working template for the equipment edit screen.

4. Update Equipment edit save process
- When clicking an equipment number, load the latest SAP row as it does now.
- On Save, build the payload from the live SAP row plus user edits.
- Preserve required SAP fields from the live row/template if the UI does not expose them.
- Send through the shared helper using the configured active Change Equipment POST API.

5. Parse your SAP success response correctly
- Treat this response as success even if there is no `STATUS` field:
```text
[
  {
    "MSGTXT": "Equpiment 10000065 updated successfully.",
    "NUMBER": "200"
  }
]
```
- Treat failure messages like `Data is not available`, `error`, `failed`, or HTTP errors as failures.
- Show the SAP message directly in the success/error toast.

Technical details

Files to update:
- `src/lib/sapEquipmentChange.ts`
  - New shared helper for Change Equipment.
  - CSRF pre-fetch with same-session cookie handling.
  - Payload normalization to enforce `{ CHANGE: { ... } }`.
  - Business response parsing for `MSGTXT`, `NUMBER`, and optional `STATUS`.
- `src/pages/CreateEquipment.tsx`
  - Build the proper `CHANGE` payload.
  - Use `PMLOC` instead of the current `STORT` field for change payload.
  - Include `BUKRS`.
  - Use shared Change Equipment helper in edit mode.
- `src/pages/SapIntegration.tsx`
  - Add Change Equipment detection.
  - Pre-fill the Test API body with your sample payload.
  - Route Change Equipment tests through the same helper.
  - Store the last successful Change Equipment payload template.

No database or backend schema changes are needed.