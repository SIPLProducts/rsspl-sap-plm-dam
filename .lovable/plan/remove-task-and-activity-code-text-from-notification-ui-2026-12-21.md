# Remove Task and Activity Code Text from Notification UI

## Scope
Remove the **Task Code Text** and **Activity Code Text** headings and inputs completely from their respective tabs in Notification Create, Change, and Display. Keep Task Code and Activity Code selectors, separate Task Text and Activity Text fields, and all other fields unchanged.

## Presentation-only changes
The shared array-table renderer already filters Cause Code Text from visible columns while preserving the complete schema and underlying rows. Extend that presentation-only approach to Tasks and Activities.

- Filter Task Code Text using `TASK_CODE_TEXT`, the resolved Task F4 code-text target, and the normalized Task Code Text label.
- Filter Activity Code Text using `ACT_CODE_TEXT`, the resolved Activity F4 code-text target, and normalized Activity Code Text / Act Code Text labels.
- Support mixed-case keys and configured target-field names without hiding unrelated text fields.
- Remove the headings and inputs from rendering, not merely conceal them with styling.
- Continue using the visible column count for empty-row alignment, including the existing task-selection column where applicable.
- Keep the complete schema for Add eligibility and blank-row creation, and retain all underlying row values.

## Preserve existing behavior
Do not change F4 requests, group-dependent code selection, internal code-text population, validations, configured templates, payload mappings, Save handlers, endpoints, configuration records, or database data.

Keep Task selection, Release/Complete actions, status, original SAP identifiers, displayed sort numbers, add/remove controls, manual Task/Activity Text, and Display/completed-record restrictions unchanged. Keep the prior Cause Code Text removal and combined Object & Damage Parts tab unchanged.

## Verification
- Check both tabs in Create, Change, and Display with controlled SAP responses: removed headings/inputs are absent, while group/code selectors and separate manual text fields remain.
- Cover canonical, mixed-case, configured code-text targets and label-based mappings.
- Exercise group/code selection, manual text preservation, add/remove behavior, empty rows, and read-only Display.
- Run relevant Task/Activity F4, array-schema, sort-number, task-action, mode, and payload regression tests; retain assertions for internal code-text values and existing request shapes.
- Check desktop and narrow-screen layout, then inspect the final build checks.
- Report unrelated existing failures separately. Do not write to live SAP or deploy to QAS.
