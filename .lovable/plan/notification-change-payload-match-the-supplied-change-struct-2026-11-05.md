# Notification Change payload: match the supplied CHANGE structure

## Goal
When you click Save in Edit Notification, the request sent to SAP has exactly the shape in your uploaded file, filled with the values on screen.

## Target structure (from your file)
```text
CHANGE
  QMNUM, EQUNR, QMTXT, PRIOK, MSAUS,
  STRMN, DESSTTIME, LTRMN, DESENDTM,
  AUSVN, AUZTV, ENDMLFNDATE, ENDMLFNTIME,
  LONG_TEXT, REVISION, MALFUNCTION_TPLNR, MALFUNCTION_EQUIPMENT,
  EFFECT, USER_RESPONSIBLE
  ITEMS[]    QLFDPOS, OTGRP, OTEIL, FEGRP, FECOD
  TASK[]     ITEM_SORT_NO, TASK_SORT_NO, TASK_CODEGRP, TASK_CODE
  CAUSE[]    ITEM_SORT_NO, CAUSE_CODEGRP, CAUSE_CODE
  ACTIVITY[] ITEM_SORT_NO, ACT_SORT_NO, ACT_CODEGRP, ACT_CODE, ACT_CODE_TEXT
```

## Field mapping
- QMNUM: notification number, 12 digits (unchanged rule)
- EQUNR, QMTXT, PRIOK: Equipment, Description, Priority
- MSAUS: "X" when Breakdown Indicator is ticked, else ""
- STRMN / DESSTTIME, LTRMN / DESENDTM: Required Start / End date (YYYYMMDD) and time (HHMMSS)
- AUSVN / AUZTV, ENDMLFNDATE / ENDMLFNTIME: Malfunction Start / End date and time
- LONG_TEXT, REVISION, EFFECT, USER_RESPONSIBLE, MALFUNCTION_TPLNR, MALFUNCTION_EQUIPMENT: the matching boxes on screen (blank when empty)
- ITEMS: one row per Object/Damage Part line: item no., object part group/code, damage group/code
- TASK / CAUSE / ACTIVITY: one row per line. ITEM_SORT_NO links the row to its item (blank if there isn't one). TASK_SORT_NO and ACT_SORT_NO are the row's own number, padded to 4 digits.

## What changes
- Edit Save builds the payload in this structure. It no longer adds keys that aren't in it (Functional Location, Planner Group, Planning Plant, Work Center, Maint. Plant, Reported By, Notification Date/Time, item/cause/task texts).
- Activities currently put their own number in ITEM_SORT_NO. It moves to ACT_SORT_NO, and ITEM_SORT_NO holds the linked item. Tasks get ITEM_SORT_NO the same way.
- The built-in Change Notification template is updated to this structure, so new setups get it.

## What does not change
- Create Notification, the Release/Complete/Postpone/Deletion Flag and Task actions, and the other APIs.
- The Edit screen layout, validations, the security token step, the readback, and the rule that success shows only when SAP confirms it.
- Your saved API Settings card. It isn't changed on its own. A key you add to its Request Body is still sent.

## Technical details
- New `CHANGE_NOTIFICATION_STRUCTURE` and a `shapeChangeNotificationPayload(screen, liveRow)` helper in `src/lib/sapNotificationChange.ts`. It outputs only the target keys, plus any extra keys from the configured template, and drops anything else.
- `buildChangePayload` in `CreateNotification.tsx` uses it. Arrays map from the existing items/causes/tasks/activities state. Item links use each row's existing item reference.
- `buildChangeNotificationPayload` stops adding unknown top-level incoming keys only for this structure. API Settings' own test path stays as it is.
- New test `src/lib/sapNotificationChangeStructure.test.ts` uses the uploaded sample. It checks the exact key set, date/time formatting, MSAUS, 12-digit QMNUM, and ACT_SORT_NO vs ITEM_SORT_NO.
- This won't be tested with a real Save against SAP unless you say so.
