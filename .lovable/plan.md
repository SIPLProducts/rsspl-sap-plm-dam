# Notification Create payload: match the supplied structure

## Goal
When you click Save on Create Notification, SAP gets exactly the layout in your uploaded file (the same body you saved in API Settings), with the screen's values filled in.

## Target structure (from your file)
```text
ACTION, QMART, QMTXT, TPLNR, EQUNR, INGRP, IWERK, GEWRK, SWERK, MSAUS, QMNAM, PRIOK,
USER_RESPONSIBLE, QMDAT, MZEIT, STRMN, LTRMN, DESSTTIME, DESENDTM,
AUSVN, STRMLFNTIME, ENDMLFNDATE, ENDMLFNTIME, LONG_TEXT, EFFECT, REVISION
ITEMS[]    QLFDPOS, OTGRP, OTEIL, ITEM_CODE_TEXT, FEGRP, FECOD, DAMAGE_CODE_TEXT, FETXT
CAUSE[]    ITEM_SORT_NO, CAUSE_CODEGRP, CAUSE_CODE, CAUSE_CODE_TEXT
TASK[]     TASK_SORT_NO, ITEM_SORT_NO, TASK_CODEGRP, TASK_CODE, TASK_CODE_TEXT, TASK_STATUS
ACTIVITY[] ITEM_SORT_NO, ACT_SORT_NO, ACT_CODEGRP, ACT_CODE, ACT_CODE_TEXT
```

## Field mapping fixes (where values are lost today)
- **STRMLFNTIME**: filled from the Malfunction Start time. Today the screen sends this as AUZTV, which isn't in your structure, so it's dropped.
- **ENDMLFNDATE / ENDMLFNTIME**: filled from Malfunction End date and time.
- **DESSTTIME / DESENDTM**: Required Start / End times, including the times the Priority lookup suggests.
- **REVISION**: the Revision box on Create. It's currently kept on screen only and will now be sent.
- **USER_RESPONSIBLE, LONG_TEXT, EFFECT**: the matching boxes.
- **TASK.ITEM_SORT_NO**: the item the task belongs to (blank if none, like your third task).
- **ACTIVITY**: the activity's own number goes in **ACT_SORT_NO**, and ITEM_SORT_NO holds its linked item. Today the own number is put in ITEM_SORT_NO.
- Dates are sent as YYYYMMDD and times as HHMMSS (unchanged rule).

## What changes
- The Create request contains only the keys in your structure, plus any extra key you add to the saved Request Body. Screen-only extras such as DOWNTIME, CAUSETEXT, TASK_TEXT and ACTTEXT aren't sent unless your saved body has them.
- The built-in Create sample template matches this structure.

## What does not change
- Validations (including R2 Breakdown Indicator), the success-only-on-SAP-confirmation rule, no automatic resend.
- Edit/Change, the status actions, the F4 lookups and the other APIs.
- Your saved API Settings card.

## Technical details
- In `src/lib/sapNotificationCreate.ts`, add `CREATE_NOTIFICATION_STRUCTURE` and `shapeCreateNotificationPayload(built, configured)` (mirroring the Change helper). It does key aliases AUZTV to STRMLFNTIME and ENDMLFENDATE to ENDMLFNDATE, the activity ACT_SORT_NO/ITEM_SORT_NO split, and keeps extra scalar keys from the configured template.
- In `CreateNotification.tsx` `buildSapPayload`, pass revision, end-malfunction date/time and the Priority times. Then wrap the result with the shaper. `validateCreateNotificationPayload` runs unchanged on the shaped body.
- New test `src/lib/sapNotificationCreateStructure.test.ts` uses your uploaded file as the fixture. It checks the exact key set, the STRMLFNTIME alias, REVISION, task ITEM_SORT_NO and activity ACT_SORT_NO.
- No real Create is sent to SAP unless you ask.
