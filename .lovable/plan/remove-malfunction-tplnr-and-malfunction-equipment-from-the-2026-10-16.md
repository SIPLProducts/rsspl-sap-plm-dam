# Remove MALFUNCTION_TPLNR and MALFUNCTION_EQUIPMENT from the Notification screen

## Scope
- Hide the two boxes marked in the screenshot — `MALFUNCTION_TPLNR` and `MALFUNCTION_EQUIPMENT` — from the shared Notification Create/Edit workspace. In the screenshot they sit in **Malfunction data → Start / End**, between End of Malfunction Time and Start of Malfunction Time.
- Keep every other field, section, tab, and control exactly as it is: Malfunction Start Date/Time, End of Malfunction Date/Time, Start of Malfunction Time, Breakdown Indicator, Breakdown Duration and its unit all stay.
- Presentation only. No API settings, endpoints, request payloads, action buttons, or SAP safeguards change.

## Technical approach
- `src/lib/notificationFieldGroups.ts` already holds the presentation-only removal set (`hiddenHeaderFields`) used by the earlier field removals (Assembly, Department/User Responsible, Defect Type). Add the normalized forms of these two fields to that set: `malfunctiontplnr`, `malfunctionequipment`, plus the human-label spellings `malfunctionfunctionlocation` and `malfunctionequipment` so a configured label rather than the raw SAP key is also caught.
- Matching is normalized (underscores and spaces ignored), so `MALFUNCTION_TPLNR`, `MALFUNCTIONTPLNR`, `MALFUNCTION_EQUIPMENT`, and `MALFUNCTIONEQUIPMENT` are all covered whichever casing or separator the SAP configuration uses.
- That single set is already applied everywhere the workspace renders configured fields — the Malfunction data section (via `orderedMalfunctionFields`/`visibleFields`), the Responsibilities effect fields, and the breakdown duration list — so no component edit is needed and no empty placeholder box is left behind.
- Request building is untouched: both the Create payload and the Change payload spread the full configured field values (`apiFieldValues`) in `src/pages/CreateNotification.tsx`, so these two fields keep their hydrated SAP/configured values and are still sent to SAP. No change to `sapNotificationCreate.ts`, `sapNotificationChange.ts`, `sapNotificationEdit.ts`, the middleware, or any endpoint.

## Tests
- `src/test/NotificationWorkspace.test.tsx`: extend the existing hidden-configured-fields test with the two fields in both raw-key form (`MALFUNCTION_TPLNR`, `MALFUNCTION_EQUIPMENT`) and label form, asserting neither box renders on the Malfunction data tab while the neighbouring malfunction controls still do.
- `src/test/notificationFieldGroups.test.ts`: assert `isHiddenHeaderField` returns true for both under key, label, and underscore-free variants, and that `orderedMalfunctionFields` drops them without reordering the rest.
- Keep the existing Create/Change payload tests passing, including the check that configured hidden values are preserved without live SAP writes.

## Verification
- Run the Notification regression tests, typecheck, and the preview build.
- Open a notification in the browser and confirm the Malfunction data tab shows no `MALFUNCTION_TPLNR` or `MALFUNCTION_EQUIPMENT` box, the remaining fields keep their positions and values, and the other four tabs still work with no page errors.

## Out of scope
- The Notifications list table, which builds its columns from the live SAP response and active configuration, is left unchanged. Tell me if those two columns should be dropped there too.
