# Fix: Purchasing Organization search shows "read request timed out"

## What is happening
The search button next to Purchasing Organization asks SAP for the Work Order search list (the same list that also feeds Maintenance Activity and Revision). SAP / the middleware did not answer within the time limit (about 35 seconds), so the app stopped waiting and showed "Middleware/SAP read request timed out". No data was wrong on the screen; the list simply never arrived.

Likely reasons (not yet confirmed against the live server):
- The SAP search service returns all lists in one large reply and is slow.
- Each search button (Maintenance Activity, Revision, Purchasing Organization) asks SAP again for the same full list, so repeated clicks queue up slow requests.

## Fix
1. Load the Work Order search list once and share it: Maintenance Activity, Revision and Purchasing Organization reuse the same reply (and one in-progress request) instead of each asking SAP again.
2. Give this search lookup a longer wait (60 seconds) before giving up, only for this read; all other SAP calls keep their current timing.
3. If the lookup still times out, keep the existing Retry button and show a clearer message ("SAP search list took too long — check middleware/SAP and retry").
4. Nothing else changes: the selected value still goes into EKORG exactly as today, manual typing still works, no payload or validation changes.

## Verification
- Add checks that the three fields share one request and that the longer wait applies only to this lookup.
- Run the existing Work Order search tests.
- You check live: open an operation's External popup and click the Purchasing Organization button. If it still times out, we check the middleware log for the f4_help_funct call on the server.

## Technical details
- `src/lib/sapWorkOrderF4.ts`: module-level promise cache of the raw F4 body (cleared on failure); `normalizeWorkOrderF4Options(body, field)` per field; call with `timeout: max(config.timeout, 60000)`.
- `src/components/shared/SapF4PickerButton.tsx`: unchanged except message wording.
