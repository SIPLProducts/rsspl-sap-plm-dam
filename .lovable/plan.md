# Release Task / Complete Task: no "Select an API" dropdown

## Cause (confirmed)
The app picks the API for each button by reading the ACTION saved in that API's request body.
- **Task Release** API: ACTION = `TASK_RELEASE` (correct)
- **Task_Complete** API: ACTION = `TASK_RELEASE` (copied by mistake)

So when you press Release Task, the app finds two Release APIs and asks you to choose. Complete Task can't find a matching API either, because its card also says "release".

## Fix
1. **Correct the Task_Complete API setting**: change its sample ACTION to `TASK_COMPLETE`. That matches what Complete Task already sends to SAP. No other field changes.
2. **Safety guard in the app**: an API whose name says "Task Complete" is never offered for Release Task, and one named "Task Release" is never used for Complete Task, even if its sample body is copied wrong again. This touches only how each button picks its API.
3. The buttons, confirmation popup, data sent to SAP and SAP message popup stay the same.

## Result
- **Release Task** goes straight to the Task Release API, with no dropdown.
- **Complete Task** goes straight to the Task_Complete API, with no dropdown.

## Technical details
- Data: in `sap_api_configs`, set `body_template` ACTION to `TASK_COMPLETE` for name `Task_Complete`.
- `src/lib/sapNotificationReleaseConfig.ts` (`getNotificationReleaseConfigs`): for TASK_RELEASE, drop task-complete-named cards from the dedicated matches when other matches remain.
- `src/lib/sapNotificationTaskComplete.ts`: accept dedicated `TASK_COMPLETE` cards, and exclude task-release-named cards.
- Add tests: with both cards active (including the miscopied template), each button resolves to exactly its own card.
- Publish is needed for the guard to reach the live site. The settings fix applies right away.
