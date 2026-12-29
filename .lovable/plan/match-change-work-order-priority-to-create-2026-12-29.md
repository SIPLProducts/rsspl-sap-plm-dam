# Match Change Work Order Priority to Create

## Confirmed cause
The shared field renderer selects the Priority dropdown only when the configured key is exactly `PRIOK`. It already binds both `PRIOK` and lowercase `priok` to the same Priority value, but lowercase Change fields miss the dropdown branch and render as an input. The fallback Priority slot also uses a generic input.

## Change
Make **Change Work Order → Dates → Priority** use the same dropdown as Create:
- 1 - Very High
- 2 - High
- 3 - Medium
- 4 - Low

Keep the current loaded selection and the existing “Select priority” placeholder for a blank value. Preserve Create's handling of an existing SAP value outside the four choices rather than clearing or silently replacing it.

## Technical details
1. Recognize Priority case-insensitively in the configured-field renderer and give it precedence over Change's generic draft-input branch.
2. Reuse the existing Priority dropdown presentation for the Change-only fallback slot when no configured Priority field is available. Keep its existing value source and update handler; do not add an unsupported write mapping.
3. Keep existing `PRIOK`/`priok` bindings, numeric code values, required indicators, validation, and request builders unchanged. Labels must never become request values.
4. Retain normal dropdown keyboard navigation and selection. Do not modify global keyboard handling, other controls, or other SAP field aliases.
5. Leave Create's choices and behavior, Display's read-only behavior, and the disabled Damage/Notification Dates cards unchanged.

## Verification
- Test uppercase and lowercase configured Priority fields, the fallback control, blank values, and existing nonstandard SAP values.
- Verify mouse and keyboard selection, the loaded selection, and selection retention when switching tabs.
- Confirm controlled Change requests still carry the selected code through the original configured key without changing other values or adding keys.
- Check Create, Change, and Display at desktop and phone widths; run focused Priority and existing read-only-card regression tests and check compilation.
- Perform no live SAP writes and no deployment to QAS.

No other fields, logic, API settings, database, or services will be changed.
