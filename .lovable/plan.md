# Create Work Center via live SAP POST

Wire the Create Work Centre screen to the DAM SAP create API and remove the mock save.

## API

- Path: `/dam/work_center/center?sap-client=300` (relative — inherits host, credentials, proxy from the active SAP system / middleware)
- Method: POST, Basic auth
- Request: header keys `arbpl, werks, verwe, ktext, planv, veran, vgwts, steus` plus an `items` array with `ktext, werks, meins, ngrad, aznor, forkn, kostl, begda, endda, kapart, PLANR, begzt, endzt, lstar, pause`
- Response: `[{ MSGV1, MSGV2, MSGTXT, NUMBER }]`

## API Settings

Register/update an endpoint named "Create WorkCenter" (module SAP PM, POST, Basic, Active) with the path above and the full body template shown in the Request tab, alongside the existing "Display Work center" PUT endpoint.

## Create Work Centre screen

Rebuild the form to cover exactly the payload keys, grouped as:

- Header: Work Center (ARBPL), Plant (WERKS), Work Center Category (VERWE), Short description (KTEXT), Key for task list usage (PLANV), Person Responsible (VERAN), Standard value key (VGWTS), Control key (STEUS).
- Capacity item (one row, matching `items[0]`): Capacity Short Text (KTEXT), Plant (WERKS), Capacity Base Unit of Measure (MEINS), Capacity Utilization Ratio % (NGRAD), Number of Individual Capacities (AZNOR), Formula for Other Capacity Requirements (FORKN), Cost Center (KOSTL), Start Date (BEGDA), End Date (ENDDA), Capacity category (KAPART), Capacity Responsible Planner Group (PLANR), Start Time (BEGZT), End Time (ENDZT), Activity Type (LSTAR), Cumulative length of breaks per shift (PAUSE).


All fields are manual entry — no hardcoded dropdown lists or sample values. Dates are entered with date inputs and sent compacted to `YYYYMMDD`; times entered as time inputs and sent as `HHMMSS` (the `pause` field stays free text as SAP expects `1:30:00`).

Save behaviour: POST through the proxy, disable the button while in flight, show the SAP `MSGTXT` in a success toast (error text on failure), then navigate back to Work Centres. No payload/response cards on screen — details remain visible in the browser Network tab.

## Technical notes

- New `src/lib/sapWorkCenterCreate.ts` mirroring `sapEquipmentCreate.ts`: sample payload/response, async config lookup (`Create WorkCenter` / `Create Work Center` / `Create Work Centre`, POST) awaiting cloud configs + SAP systems + middleware, payload builder, `callSapViaProxy`, and message extraction from `MSGTXT`.
- `src/pages/CreateWorkCentre.tsx` rewritten to the field set above with state-driven inputs.
- No changes to the Work Centres display screen, other endpoints, or the middleware.
