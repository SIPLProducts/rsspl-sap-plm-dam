# Plan: Fix Equipment SAP API Integration

## What is causing the error

I checked the current Equipment integration and the saved API Settings data.

The Equipment screen calls the configured **Get Equipment** endpoint through the middleware. The saved **Get Equipment** row still has endpoint-level values that override the global SAP System:

- Base URL is saved on the endpoint as `https://sap-server:8000`
- SAP client is saved on the endpoint as `100`
- Connection mode is saved as `VPN Tunnel`

The active SAP System is configured separately with the correct DAM host and client:

- Base URL: `http://10.150.1.23:8001`
- SAP client: `300`

Because the current resolver lets endpoint-level values win over the global SAP System, the Equipment screen can send the request to the wrong target host. Postman works because it is calling the correct URL directly:

```text
GET http://10.150.1.23:8001/dam/ie01/create?sap-client=300
```

## Fix

1. **Correct the Equipment API configuration**
   - Update the saved **Get Equipment** API row so it uses the correct DAM endpoint configuration.
   - Keep the endpoint path as `/dam/ie01/create?sap-client=300`.
   - Align the SAP client with `300`.
   - Make it inherit the active SAP System and middleware settings instead of using stale endpoint-level host/mode values.

2. **Make Equipment display lookup stricter**
   - Update the Equipment screen helper so it selects the intended `Get Equipment` / `Display Equipment` endpoint only.
   - Avoid falling back to broad keywords that could accidentally match unrelated APIs.

3. **Ensure URL building is safe**
   - Keep the final request URL as:

```text
http://10.150.1.23:8001/dam/ie01/create?sap-client=300
```

   - Do not duplicate or overwrite `sap-client` if it already exists in the endpoint path.

4. **Preserve existing functionality**
   - Do not change Equipment Create/Edit APIs.
   - Do not change Functional Location APIs.
   - Do not change middleware security allowlist logic.

5. **Verify**
   - Check that the Equipment page uses the correct proxy payload URL.
   - Confirm the screen no longer shows `SAP target host is not allowed by this middleware` when the active system is `10.150.1.23:8001`.
   - Confirm SAP response rows are normalized and displayed in the Equipment table.

## Technical details

Files/data to update after approval:

- `src/lib/sapEquipment.ts`
  - Tighten config selection for Equipment display.
  - Improve error handling so middleware errors remain readable.

- `src/lib/sapConfig.ts`
  - Adjust URL/config resolution only if needed so global SAP System settings reliably control the host for endpoint configs intended to inherit globals.

- Backend data
  - Correct the persisted **Get Equipment** API Settings row so it no longer carries stale placeholder/old host values that override the active SAP System.
