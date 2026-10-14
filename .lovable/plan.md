# Fix "Creation is unconfirmed" on Create Notification

## What the logs show
- The app sent a complete Create request (type R1, functional location, equipment, plant, priority, long text, one Item, Cause, Task, Activity).
- SAP answered status 200 with `content-length: 0` — a completely empty reply after ~17 seconds. The app did not drop anything; there was nothing to read.
- In the request, every Cause/Task/Activity row has a sort number ("1"), but the **Item row's sort number (`QLFDPOS`) is empty** (`""`). The earlier "Indicate sort number" problem on Activities had the same cause. Causes are linked to their Item by sort number, so an Item without one likely makes SAP's create logic stop without writing a reply.

## Fix in the app
1. Give new Item rows a sort number on save, the same way Causes/Tasks/Activities already do: keep any existing number, number new rows after the highest one, match the existing zero-padding. Applies to Create and Change.
2. Keep the safety guard as is: if SAP still replies with nothing, the app keeps the values and warns instead of claiming success (prevents duplicates).
3. Add tests for Item numbering; no other fields, payload shape or screens change.

## Needs the SAP team (cannot be fixed in the app)
An SAP service should never answer 200 with an empty body. Ask the ABAP developer of `/dam/notification/notification` to always return the result (new `QMNUM` or the error message in `MSGTXT`), even when creation fails. Also please check IW23 whether "WEB TO DAM 10" was created, to avoid duplicates.

## Technical details
- Extend `fillNotificationSortNumbers` usage in the Create/Change payload builders to the `ITEMS` array with key `QLFDPOS` (key resolved case-insensitively from the configured template, not hardcoded casing).
- Root cause is likely, not confirmed — confirmed only once a retest returns a notification number.
