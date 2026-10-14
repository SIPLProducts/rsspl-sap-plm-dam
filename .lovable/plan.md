# Add the Effect field beside End of Malfunction Date

## What you will see

On the Notification screen (Create and Edit), the **Malfunction data** tab gets an
**Effect** box placed immediately beside the **End of Malfunction Date** box, in the
same row, matching the SAP layout. Whatever you type there is sent to SAP on save,
and when you open an existing notification the box shows the value SAP holds for it.

## Why the field is missing today

The Effect value (SAP key `EFFECT`) is already part of the saved Create, Change and
read configurations, and the app already groups it under an "effect" category. When
the Malfunction Effect tab was removed earlier, that category stopped being rendered
anywhere — so the field exists in the request but is invisible on screen. Nothing is
hardcoded to add it back; it comes from the same live configuration.

## Steps

1. **Shared field-placement rules** — a small helper module that owns which fields
   belong to which section, which fields are hidden, and the rule "Effect-group fields
   sit directly after the End of Malfunction Date field". Both the screen and the save
   logic use this one definition, so nothing drifts.
2. **Screen** — the Malfunction data "Start / End" section renders the Effect box in
   the cell beside End of Malfunction Date. Layout, spacing, responsiveness and every
   other section stay exactly as they are.
3. **Display label** — the box is titled **Effect** (currently it would show the raw
   code `EFFECT`), consistent with how other boxes are titled.
4. **Save behaviour**
   - Create: the value you enter is sent as `EFFECT`. If you leave it empty, an empty
     `EFFECT` is sent — the example value stored in the saved request template
     (`"2"`) is no longer sent on its own.
   - Edit: the notification's current SAP value loads into the box and your edit is
     sent; untouched fields keep behaving as they do now.
5. **Tests and verification** — unit tests for placement and for both payload cases,
   the full suite, a clean build, and a controlled browser pass (sample data, no live
   SAP writes) at wide, medium and phone widths.

## What does not change

No API endpoints, credentials, payloads keys, validations, tabs, tables, or other
fields. Effect remains a plain text box, exactly as in SAP (no dropdown, no invented
option list, no F4 lookup — none was provided).

## Technical details

- **New** `src/lib/notificationFieldGroups.ts` — moves `groupFor`, `isHiddenHeaderField`
  out of `src/components/shared/NotificationWorkspace.tsx`, adds
  `isMalfunctionEndDate(field)` (matches `ENDMLFNDATE` / `ENDMLFENDATE` /
  "End of Malfunction Date") and `renderMalfunctionSection(fields)` which returns the
  malfunction-group nodes with effect-group nodes inserted after the last
  End-of-Malfunction-Date node (`ENDMLFNDATE` is the key SAP reads back).
- **`src/components/shared/NotificationWorkspace.tsx`** — the Malfunction data
  "Start / End" section uses `renderMalfunctionSection(dynamicFields)` in place of
  `renderDynamic('malfunction')`; `referenceField('Malfunction End Date')` /
  `('Malfunction End Time')` placeholders stay unchanged.
- **`src/pages/CreateNotification.tsx`** — `REQUEST_FIELD_LABELS` gains
  `EFFECT: 'Effect'` (display only, line ~80); `buildSapPayload` (line ~690) also
  spreads the screen value for every rendered effect-group field, so a blank box sends
  `EFFECT: ''` instead of the template sample. `buildChangePayload` is untouched —
  its template shape is already blanked and live values are filled from SAP.
- **Tests** — extend `src/test/NotificationWorkspace.test.tsx` (Effect renders in the
  Malfunction data section, directly after the End of Malfunction Date node) and add
  create-payload cases to `src/test/sapNotificationCreate.test.ts` (blank stays blank,
  typed value reaches `EFFECT`, no other key changes).
- **`src/lib/AGENTS.md`** — one added rule: section placement lives in
  `notificationFieldGroups`, and a field the screen renders must be sent as the screen
  value, so template samples cannot leak.
- Note for later (not part of this change): the Create template also carries example
  text in `LONG_TEXT`, and two End-of-Malfunction-Date boxes come from two configured
  keys (`ENDMLFENDATE` and `ENDMLFNDATE`) — both appear in your working Postman body,
  so neither is removed here.
