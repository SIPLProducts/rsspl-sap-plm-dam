# Isolate This Application’s SAP Middleware

## Confirmed diagnosis

- This project’s current API configurations do not contain `10.150.150.156:8001`, `/svis/grn_miro/report`, or an SViS endpoint.
- The local middleware does not choose an SAP URL itself. Its `POST /proxy` route forwards the `url` supplied in the incoming request body.
- Therefore, the repeated SViS calls are reaching this middleware from another application, browser session, scheduled process, or stale deployment that has the same middleware/ngrok URL and `PROXY_SECRET`. The 10-minute spacing strongly indicates a recurring caller rather than URL construction by this project.

## Changes

1. Add an app-specific target allowlist to the middleware, configured through environment variables, so only the intended SAP host/IP and port can be reached.
2. Reject requests for unapproved targets before the CSRF fetch or SAP connection attempt, with a clear `403` response and safe log entry.
3. Include the request origin and approved/rejected target host in middleware logs to identify which application is calling it without logging credentials.
4. Update `.env.example` and the middleware guide with the new allowlist setting and isolation steps.
5. Document the operational reset: use a new, unique `PROXY_SECRET` for this application’s middleware, update only this project’s Connection Mode Password, restrict `ALLOWED_ORIGINS` to this project’s preview/published/custom origins, and do not reuse the SViS middleware/ngrok endpoint.
6. Verify that an approved SAP target is forwarded and that the SViS target is rejected immediately without waiting for a timeout.

## Technical details

- Match targets using parsed URL hostname plus port, not substring matching.
- Keep HTTPS tunnel access and the shared secret mandatory; CORS alone is not treated as authorization because non-browser clients can bypass it.
- No application business workflow or SAP endpoint configuration will be changed.