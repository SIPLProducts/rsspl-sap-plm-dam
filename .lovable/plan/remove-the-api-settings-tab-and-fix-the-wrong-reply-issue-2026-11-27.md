# Remove the API "Settings" tab and fix the wrong-reply issue

## What I found
- On the Delete Role API, the **Connection Mode URL** box in the Settings tab holds `261126`. That is not a web address.
- Because something is typed there, the app uses it as the address of the middleware instead of the real Middleware URL. The request never reaches SAP, so the app gets its own web page back. That is the `<!doctype html> ... Revenion-DAM` text with status 200 in Test API.
- Other APIs with leftover values in that tab can fail the same way.

## What will change
- Each API's screen in API Settings keeps the tabs **API Details, Request, Response, Test API**. The **Settings** tab is removed. The Active switch, Test and Save at the top stay.
- Every API then always uses the shared settings, as described under Middleware Configuration and SAP Systems:
  - Middleware URL and proxy secret come from Middleware Configuration.
  - SAP host, credentials and client come from the active SAP System.
- Saved values in each API's Request, Response and API Details tabs, and the SAP addresses, stay unchanged. Values already typed in the old Settings tab stay stored but are no longer used, so nothing is deleted.
- Timeout keeps its current value per API, falling back to the Middleware Configuration timeout.

After this, Test API on Delete Role sends the request through your real middleware to SAP and shows SAP's reply.

## Technical details
- `src/pages/SapIntegration.tsx`: remove the `settings` TabsTrigger and TabsContent. Don't change other tabs.
- `src/lib/sapConfig.ts` `resolveConfig`: ignore per-API `baseUrl`, `sapClient`, `username`, `password`, `connectionMode`, `connectionModeUrl` and `connectionModePassword` overrides, and always use the active SAP System and the Middleware settings. Keep `timeout` as it is.
- Tests that set those per-API overrides get updated to the inherited behaviour. Add a test where the override is `261126` and the proxy URL is still the Middleware URL.
- Update the API Settings rule in `AGENTS.md`.
