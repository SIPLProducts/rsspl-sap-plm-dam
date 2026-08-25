# API Settings screen: card layout is already in the code

## What I verified

I loaded `/sap-integration` in a real browser against the current code and captured the rendered screen. It already matches your second reference image exactly:

- Header: "SAP API Settings" + "Global SAP connectivity — endpoints, systems and middleware used across every screen."
- Three tabs: APIs / SAP Systems / Middleware Configuration
- Search endpoints field + blue "Add API Configuration" button
- 3-column card grid (name, method badge, description, endpoint path, DEV/Basic/Active badges, Enabled toggle, edit / run / delete icons)

The old table layout in your first screenshot ("Manage SAP API endpoint configurations, field mappings, and connectivity." + Name/System/Endpoint/Method/Auth/Status columns) no longer exists anywhere in the codebase. That text string is not present in any source file, so the first image is a stale cached render of an older bundle in the Lovable editor preview iframe, not the current app.

## Proposed action

No changes to the API Settings UI are needed — rewriting it would risk breaking working APIs for no visual gain.

1. Clear the stale preview: hard-refresh the preview (or open the preview URL in a new tab / reload the editor). This alone should show the card grid.
2. If it still shows the old layout after a hard refresh, I will add a small cache-busting measure so the editor preview cannot serve an old bundle: ensure `index.html` sends no-store for the document and that no leftover service worker registration is caching assets (the project currently has no `sw.js` or manifest in `public/`, so if a service worker is still registered in your browser from an earlier build, it must be unregistered — I can add a one-time unregister snippet in `src/main.tsx`).

## Not changing

- No changes to any API configuration, `sapConfig.ts` logic, middleware, routing, or other screens.
