# Update the supplied SAP middleware

## Outcome
Provide a complete replacement middleware implementation based on the uploaded code, with SAP GET request bodies forwarded exactly like Postman while preserving the existing proxy secret, Basic Auth headers, CSRF handling, host allowlist, CORS, logging, and response envelope.

## Changes
- Replace the write-only payload rule (`data: isWrite ? body : undefined`) so an explicitly configured payload is forwarded for every HTTP method, including GET.
- Keep requests without a configured payload bodyless.
- Retain the existing `/proxy` and `/health` behavior and all current security checks.
- Include the complete updated `server.js` and its small `requestData.js` helper so the code can be copied directly into the local middleware folder.
- Confirm the middleware starts successfully and the GET Work Order request forwards its JSON body.

## After updating
Restart the local middleware process running on port 3009 so the tunnel uses the new code.
