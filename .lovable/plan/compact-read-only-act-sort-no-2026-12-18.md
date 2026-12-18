# Compact read-only Act Sort No

## Change
- In Notification Create, Change, and Display, show **1** read-only for every Activity row’s **Act Sort No** (`ACT_SORT_NO`) field.
- Make this display-only, matching the existing Cause and Task Sort No approach. Preserve the underlying Activity values and all SAP response/request bindings.
- Give only this field the same compact 4rem (64px) width, centered text, height, and read-only appearance used by the compact sort-number fields.
- Keep Item Sort Number, other Activity fields, row ordering, Add/Remove controls, lookups, validations, and all other functionality unchanged.
- Do not introduce Act Sort No where the configured columns do not supply it.

## Technical scope
- Add an Activity-only `ACT_SORT_NO` rendering branch in `CreateNotification.tsx`, separate from the existing Item Sort Number branch. It must not update row state.
- Add narrowly scoped styling in `notification-workspace.css`.
- Leave SAP payload builders, integrations, and database structures untouched.

## Verification
- Add focused checks for multiple Activity rows in all three modes: each Act Sort No shows read-only 1, including rows with blank or different underlying values.
- Verify compact sizing and alignment in desktop/mobile browser checks and confirm other Activity fields remain usable as before.
- Check that simulated Create and Change requests retain their existing Activity sort values and mappings rather than receiving the displayed constant.
- Run relevant Notification tests and check the latest build result. Report any unrelated existing failures separately.

## Deployment
No publishing or deployment to QAS or Production is included.
