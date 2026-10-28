# Fix the Notifications list ("Invalid or missing x-proxy-secret")

## Cause (confirmed)
I checked the saved API settings. **Get Notifications** is the only API with its own Connection Mode Password. Every other API, including Work Orders, has that box empty and uses the shared Middleware Proxy Secret, which matches your middleware. Get Notifications sends its own old password, so the middleware rejects it. The Notifications page then shows no data and zero counts.

## Fix
- Clear the saved Connection Mode Password on the Get Notifications API only. It will then use the shared Middleware secret like every other API.
- Nothing else changes: the address, SAP user and password, request body and other APIs stay the same.

## After the fix
- Reload the Notifications page. It should load from SAP, the same way Work Orders does.

## Technical details
- One data update: `update sap_api_configs set connection_mode_password = '' where name = 'Get Notifications'`. No code changes.
