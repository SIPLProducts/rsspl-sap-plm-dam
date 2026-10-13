# Remove the Additional Notes field

## Scope
- Remove the **Additional Notes** text box from the Notification screen (the one under Long Text in the Subject section).
- Apply to both Create and Edit, which share the same Notification workspace.
- Long Text, Description (QMTXT), Breakdown Indicator, all other sections, tabs, toolbar controls, and the existing layout styling stay exactly as they are. Remaining content flows naturally with no empty gap or leftover heading.

## Technical approach
- The shared Notification workspace currently renders this field as the last item of the Subject section; the screen supplies it as a separate "notes" control. Remove only that presentation slot, so the Subject section ends with Long Text (and any mapped long-text field) plus nothing else.
- The screen's own copy of this value is used only for display and for the in-memory form snapshot — it is never part of the Create or Change request sent to SAP (verified against the request builder). Remove that screen-only value, its reset on record switch, and its entry in the form snapshot, so no dead control or unused state is left behind.
- No API settings, endpoints, payloads, CSRF handling, action popups, save safeguards, F4 pickers, header display, item/task/activity numbering, or SAP safeguards change. Nothing else on the screen is touched.

## Verification
- Update the focused workspace tests so they confirm Additional Notes is absent from Subject while Long Text, Description, and the tab controls remain; keep the existing check that unrelated header controls and the attachment area stay hidden.
- Update the Edit-loading tests that currently type into and read back this field: retention of user edits across a delayed SAP read is re-checked using Description and Long Text instead, and the record-switch reset is checked on Description alone.
- Run the Notification regression suite and confirm the build is clean.
- Visually check Create and Edit for clean Subject alignment, then run controlled Create and Edit submissions to confirm the requests sent are byte-for-byte the same as before this change (no new or missing keys), without any live SAP writes.
