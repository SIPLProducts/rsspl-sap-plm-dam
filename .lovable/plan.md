# Fix Add rows on Notification Create and Edit

## Scope
- Fix the Add Cause issue shown in the Edit screenshot, and check Add Task/Add Activity because they share the same row-building path.
- Keep Create behavior, existing layout, labels, serial numbering, lookups, other tabs and action buttons unchanged.

## Findings
- The screenshot shows Edit adding rows containing only a delete icon, while Create shows the Cause fields.
- The shared table currently derives both its columns and new-row fields exclusively from the first row of the selected request template. Edit selects the Change configuration; Create selects the Create configuration.
- If that section is missing, empty or represented by an empty object in the Change template, Add appends an empty object and Causes renders no fields. Tasks/Activities can similarly show only their display-only serial column.
- This code path explains the screenshot, but the affected saved Change configuration still needs checking before its exact configuration cause is confirmed.

## Changes
1. Verify the affected Change section and reproduce the headerless Add behavior using controlled responses, without live SAP writes.
2. Use one shared, non-mutating row-schema resolver for table columns and Add. Prefer the active screen's configured section, retain configured field names/casing and labels, and use matching field mappings and verified live section fields when the first template row does not describe the section. A matching Create section can supply a presentation fallback only; it must never replace the Change request contract.
3. Add a blank row with the resolved editable fields rather than an empty object. Preserve existing row values, identifiers, cause-to-item links and hidden metadata; never copy another row's IDs or values into a new row.
4. Keep serials display-only and automatically consecutive after additions/removals. Preserve correct row targeting for edits, deletes and dependent group/code selections.
5. If no supported editable fields can be resolved, prevent adding an unusable blank row and show a clear configuration message. Fields not supported by the active write contract stay read-only; prevent silently saving a new row whose entered values would be discarded. Do not invent SAP fields or extend a configured request template.

## Technical boundaries
- Keep POST and PUT selection separate and retain the complete configured request shapes, existing validation, CSRF handling, success checks and single-submission safeguards.
- Do not change the Change payload builder's contract or route Edit writes through Create.
- Retain immediate selected-record preview, background verification and protection of edits/additions from late reads.
- Leave the existing Items Add path unchanged unless verification identifies the same defect there.

## Verification
- Test populated templates, empty sections, empty first rows, absent sections, mapped fields, mixed casing and live rows with extra metadata.
- Verify repeated Add, edit, delete, tab switching and delayed refresh in both Create and Edit; each added row must have usable fields and correct sequential numbering.
- Verify group/code lookup selections attach to the correct row and existing IDs/links remain unchanged.
- Run Notification regressions and controlled browser Create/Edit saves with request inspection and UI readback. Confirm unsupported requests are blocked rather than silently losing values; perform no live SAP writes.