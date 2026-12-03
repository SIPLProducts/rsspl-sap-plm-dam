# Why "Reached SAP — HTTP 404" appears

## Diagnosis (nothing is broken)
The Test connection button sends a plain request to the bare SAP address (`http://10.150.1.21:8103/`) with no page path. SAP has no page at that bare address, so it answers "404 – not found". Getting any answer from SAP proves the path is working: the middleware, the proxy secret, the network route to SAP and the host are all fine. That is why the message is green ("Reached SAP").
- A real problem would show red: a timeout, "Network error", or 401/403 from the middleware.
- 404 does not check the SAP username/password, because SAP rejects the missing page before it asks for a login.

## Optional improvement
Make the test clearer and also check the login:
1. Test against SAP's built-in ping page (`/sap/bc/ping`, with the sap-client), which asks for the username/password.
2. Show clear results:
   - 200 → "Connected — login OK"
   - 401 → "SAP reached, but username/password rejected"
   - 403/404 → "SAP reached (ping service not enabled in SAP — ask Basis to activate /sap/bc/ping in SICF)"
   - timeout/network → red "Cannot reach SAP"
3. Test-button feedback only. No changes to saved settings, API configs, or any SAP calls on other screens.

## Technical details
- File: `src/components/sap/SapSystemsTab.tsx`, `testConnection` (`endpointPath: '/'` → `/sap/bc/ping`; status-specific toasts).
