# Live SAP Work Center display

Wire the Work Centres screen to the live DAM SAP "Display Work center" API and remove all mock data.

## API

- Path: `/dam/work_center/center?sap-client=300` (relative, inherits host/credentials from the active SAP system and middleware, like the other DAM endpoints)
- Method: PUT
- Request: `{ "DISPLAY": { "ARBPL": "<work center>", "WERKS": "<plant>" } }`
- Response: array of work centers, each with header keys plus a nested `ITEMS` array (capacity rows)

## API Settings

Register/update an endpoint named "Display Work center" (module: SAP PM, PUT, Basic auth, active) with the path above and the DISPLAY body template, so it appears and is editable in the APIs tab exactly like the Notification/Equipment endpoints.

## Work Centres screen

- Search-first behaviour: the page opens with a small search panel — Work Center (ARBPL) and Plant (WERKS) inputs and a Search button. Nothing is fetched until the user searches.
- On search: call the endpoint through the proxy, show a loading state, then render the returned rows. Errors surface as an inline message with Retry; no data means an empty-state message.
- Results: header table showing ARBPL, WERKS, VERWE (category), PLANV (task list usage), VGWTS (standard value key), STEUS (control key), and any other keys returned. Capacity `ITEMS` (FORKN, KOSTL, KTEXT, and other item keys present) render in a nested/expandable section per work center.
- Summary cards and charts stay, but are computed from the fetched rows only; when nothing has been searched yet they are hidden.
- Remove `mockWorkCentres` usage from this screen (the mock array itself stays in `mockData.ts` only if other screens still use it; otherwise it is deleted).
- Create Work Centre screen is untouched.

## Technical notes

- New `src/lib/sapWorkCenter.ts`: async config lookup (awaits cloud API configs / SAP systems / middleware, matching "Display Work center" name variants), builds the DISPLAY payload, calls `callSapViaProxy`, and normalizes rows + nested items with tolerant key casing — same shape as `sapNotifications.ts` / `sapEquipment.ts`.
- `src/pages/WorkCentres.tsx` switches to state-driven data from that helper; existing filters operate on fetched rows.
- No changes to other modules, endpoints, or the middleware.
