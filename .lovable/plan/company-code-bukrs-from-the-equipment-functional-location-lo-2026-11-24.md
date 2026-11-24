# Company Code (BUKRS) from the Equipment / Functional Location lookup

## What you will see
When you pick an Equipment or Functional Location on the Notification screen, the **Company Code** box at the top of the screen fills with the value SAP returns (for example `3116` for equipment `100000004`). Planner Group, Work Center, plants and locations keep filling in exactly as today.

- If SAP returns BUKRS empty, the box shows blank.
- If SAP doesn't return BUKRS, the box keeps whatever it showed before (the value from the loaded notification in Edit/Display, otherwise blank).
- Display mode stays read-only; the box remains read-only everywhere, as it is now.

## What stays the same
- The lookup request is unchanged (`ACTION: FETCH`, `FETCH_TYPE`, `EQUNR`/`TPLNR` from your saved request).
- No new API entry is added; the existing "Equipment Fetch in Notification" and "Functional Fetch in Notification" entries are used.
- Create and Save requests are unchanged: Company Code is sent only if your saved request template already contains a `BUKRS` key.

## Technical details
- `src/lib/sapNotificationTechnicalObjectFetch.ts`: add `BUKRS` to `RESPONSE_FIELDS` (case-insensitive read, like the others).
- `src/pages/CreateNotification.tsx`: add a `companyCode` state set from `values.BUKRS` in `handleTechnicalObjectFetch` (only when the key is present); pass it to `<NotificationHeader companyCode=...>`, falling back to `headerValues.companyCode` from the live notification row. Overlay it onto the Create payload only when the configured template has a `BUKRS` key.
- Test in `src/test/sapNotificationTechnicalObjectFetch.test.ts` using your sample reply: BUKRS reads as `3116`; a reply without BUKRS yields no BUKRS value.
