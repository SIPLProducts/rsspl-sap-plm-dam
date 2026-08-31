# Change Work Center via live SAP PUT

Add Edit functionality to the Work Centres screen, backed by the live DAM SAP change API. No static data anywhere in the flow.

## API

- Path: `/dam/work_center/center?sap-client=300` (relative, inherits host/credentials from the active SAP system + middleware)
- Method: PUT
- Request: `{ "CHANGE": { arbpl, werks, verwe, ktext, planv, veran, vgwts, steus, items: [ { language, description } ] } }`
- Response: `[ { "MSGV1": "MECH02", "MSGTXT": "WORK CENTER MECH02 SUCCESSFULLY CHANGED", "NUMBER": "200" } ]`

## API Settings

Register/update an endpoint named "Change Work Center" (module SAP PM, PUT, Basic auth, active) with the path above and the CHANGE body template, so it is visible and editable in the APIs tab like the other DAM endpoints. Existing "Display Work center" (PUT/DISPLAY) and "Create WorkCenter" (POST) endpoints stay untouched.

## Work Centres screen

- Each row in the results table gets an Edit action that opens the edit screen for that work centre (ARBPL + WERKS).
- No other layout change; the table still shows only live searched SAP rows.

## Edit screen

- New route `/work-centres/edit/:arbpl` (plant passed as a query param), reusing the existing Create Work Centre form component in "edit" mode.
- On open, the current record is fetched live from SAP with the existing Display Work center API (`fetchWorkCentersFromSap`) and the header fields (ARBPL, WERKS, VERWE, KTEXT, PLANV, VERAN, VGWTS, STEUS) are pre-filled from the response. ARBPL and WERKS are read-only keys.
- Capacity section in edit mode shows the change-payload item fields: Language and Description (prefilled from the fetched capacity text where available). The create-mode 15-field capacity block is unchanged.
- Save sends the CHANGE payload and shows the SAP `MSGTXT` returned (success toast plus an inline result line with MSGV1/NUMBER), then returns to the list. Failures show the exact SAP/middleware message.
- Loading state while fetching, inline error with Retry if SAP returns nothing for that work centre.

## Technical

- New `src/lib/sapWorkCenterChange.ts`: config lookup ("Change Work Center" / "Change WorkCenter" / "Change Work Centre" name variants, PUT), builds the `{ CHANGE: { ...header, items } }` payload with trimmed lowercase keys, calls `callSapViaProxy`, and parses the response with the same MSGTXT/NUMBER logic as the create helper.
- `src/pages/CreateWorkCentre.tsx` gains edit-mode handling (route param detection, prefill, key fields disabled, different save call and item fields).
- `src/App.tsx` gets the new edit route; `src/pages/WorkCentres.tsx` gets the row Edit button.
- No changes to middleware, Display/Create endpoints, or other modules.
