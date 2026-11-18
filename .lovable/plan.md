# Fix Malfunction Start Time not filling in Edit and Display

## Cause
The list reads Start Time from SAP under either name `STRMLFNTIME` or `AUZTV`, and in any letter case. That is why the table shows it.

Edit and Display only read the uppercase `AUZTV` key. SAP sends the time as `STRMLFNTIME` (or in lowercase), so the Malfunction Start Time box stays empty.

## Change
- Edit and Display will read Malfunction Start Time the same way the list does: `STRMLFNTIME` first, then `AUZTV`, in any letter case. The value is cleaned the same way (for example `104921` becomes `10:49:21`).
- Malfunction Start Date (`STRMLFNDATE` / `AUSVN`) gets the same fallback, so the two stay in step.
- Nothing else changes. Create, Save payloads, the downtime calculation, the completed-notification lock and API selection all work as before.

## Technical details
- In `CreateNotification.tsx` `applySapRowToForm`, replace `sap.AUZTV` / `sap.AUSVN` with a case-insensitive lookup over `['STRMLFNTIME','AUZTV']` / `['STRMLFNDATE','AUSVN']`, using the same helper approach as `sapNotifications.ts` `valueByKey`.
- Add a small test: a live row with only `strmlfntime: '10:49:21'` fills the start time.
