# Fill Required Start/End Time from the Priority reply

## Why the times stay empty
When you pick a Priority, the screen gets SAP's reply and fills the dates. It does write the two times too, but only into time boxes the Create API settings already have. If those time boxes aren't set up there, the times are dropped. The screen then shows its own spare time boxes, and nothing fills those in. The dates in your screenshot still show today (04.11.2026), not SAP's 27.10.2026, so the dates may not be filling in either. I'll check that first.

## Fix (display only)
- After a Priority reply, put `REQUIRED_START_TIME` and `REQUIRED_END_TIME` into whichever Required Start/End Time box is on screen:
  - **Box from the API settings:** filled as now, matching the field name without caring about upper or lower case.
  - **Spare on-screen box:** filled with SAP's time. It still isn't sent to SAP, same as now.
- Malfunction start date and time still fill in as they do now.
- No changes to payloads, the Priority request, saving or validations.

## Technical details
- `CreateNotification.tsx` `runPriorityTiming`:
  - Also store `reqStartTime`/`reqEndTime` in new `priorityTimes` state.
  - Match the `put` key case-insensitively against the dynamic field keys.
- `NotificationWorkspace` gets optional `requiredStartTime`/`requiredEndTime` props. When one changes, the matching `localStartTime`/`localEndTime` is set via a `useEffect`.
- Confirm in the browser, using a mocked SAP reply, that both times appear. Also confirm the dates update, and fix that in the same handler if they don't.
- Add a test: given the sample reply, the workspace shows 11:34:50 and 19:34:50.
