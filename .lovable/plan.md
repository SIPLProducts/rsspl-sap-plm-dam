# Remove Cause Code Text from Notification Causes

## Scope
Remove the **Cause Code Text** heading and input completely from the Causes tab in Notification Create, Change, and Display. Keep all other fields and functionality unchanged.

The current Causes table generates its visible columns from configured templates, field mappings, and loaded rows. Cause F4 provides a code-text target field, defaulting to `CAUSE_CODE_TEXT`. Removing only a hardcoded input would not cover those dynamic columns.

## Changes
- Filter Cause Code Text from the rendered Causes columns only, recognizing the canonical SAP key, the resolved Cause F4 code-text target, and the normalized Cause Code Text label.
- Render neither its heading nor its input; do not hide it with CSS.
- Keep the complete schema and underlying cause rows intact. Preserve the existing Add Cause eligibility check and blank-row creation using the unfiltered schema.
- Use the remaining visible columns for the existing empty-row span so table alignment remains correct.
- Keep Cause Sort No, Item Sort Number, Cause group/code selections, Cause Text where configured, and Add/Remove controls unchanged.
- Leave Tasks, Activities, the combined Object & Damage Parts tab, and all other sections untouched.

## Preserve SAP and validation behavior
Do not change Cause F4 loading, dependent selections, internal code-text population, returned values, row identifiers, validations, Save builders, templates, endpoints, configuration records, or database data. Hidden code-text values must remain available to the existing API integrations. Display and completed-record restrictions remain unchanged.

## Verification
- Check absence of the heading and input in Create, Change, and Display with canonical, mixed-case, and configured code-text target fields.
- Verify the remaining Cause fields, add/remove controls, row ordering, group/code selection, and read-only Display using controlled responses.
- Check empty-row alignment and narrow-screen layout.
- Run Cause F4, array-schema, sort-number, mode, and payload regression tests, retaining checks that internal Cause code text is still populated and included by the existing payload rules.
- Inspect the final build checks and report any unrelated existing test failures separately.
- Do not write to live SAP or deploy to QAS as part of this change.
