# Add Now and Done to Every Time Picker

## Scope
Provide the same **Now** and **Done** actions in every editable time picker across the application. Preserve manual entry, existing values, screen layouts, validations, SAP field mappings, and request bodies.

## Confirmed current state
- The shared `SapTimeInput` and the Order Confirmation stamp picker already contain Now and Done.
- Notifications, several Work Order inputs, Create Measurement Document, Order Confirmation header times, and the shared completion Reference Time still use native browser time inputs, whose picker buttons cannot be customized consistently.
- Work Centre Start Time and End Time are editable time values currently rendered as plain text inputs.
- Completion Reference Time is shared by Notification Complete and Work Order Technical Completion, so one adapter can cover both without changing their HHMMSS request values.

## Changes
1. Use one shared time-picker popover with an editable time box, clock button, hour/minute/second selection, **Now**, and **Done**.
2. **Now** takes a fresh device-local clock reading on each click, including seconds, updates only the selected field, and leaves the popover open for review. Existing Order Confirmation behavior that also updates its paired date remains intact.
3. **Done** applies the current valid manual or selected time and closes the popover. Opening and closing without editing must not change blank, zero, compact, or specially supported values such as `24:00:00`.
4. Preserve disabled/read-only behavior, required attributes, accessible field-specific labels, keyboard handlers, and each screen's existing compact sizing. Display screens remain read-only.
5. Apply the picker to:
   - Notification header, configured, required, malfunction, and other editable time fields.
   - Work Order header, table, configured, and draft time-input branches.
   - Create Measurement Document initial and general-data times.
   - Order Confirmation header time fields, while retaining the existing Actual Data/stamp picker behavior.
   - Notification Complete and Work Order Technical Completion Reference Time.
   - Work Centre Start Time and End Time.
6. Keep the existing value adapter at each boundary: HH:MM:SS where currently used, compact HHMMSS for completion references and compact Order Confirmation values, and current Work Order configured-field normalization. Do not add fields or alter save builders, payloads, validations, or API calls.

## Technical details
- Extend the existing shared time input rather than introducing another conflicting picker design; allow screen-specific labels, sizing, keyboard handlers, and value adapters where needed.
- Replace native time inputs at the identified call sites instead of attempting to style browser-owned picker dialogs.
- Leave date-only fields, read-only text, unused filter definitions, and unrelated modules unchanged.
- No database, API configuration, SAP request-contract, or deployment changes.

## Verification
- Add focused tests proving Now uses the current local hours/minutes/seconds, refreshes on repeated clicks, affects only its field, and preserves Order Confirmation's paired-date behavior.
- Test Done commits and closes, while open/Done without edits preserves blank, `00:00:00`, `24:00:00`, compact values, and existing manual-entry validation behavior.
- Test disabled/read-only fields cannot open or change and accessible labels remain unique.
- Exercise each affected screen family and rerun existing Notification, Work Order, completion, Order Confirmation, Work Centre, and measurement-document tests, including payload-builder tests.
- Check representative screens and popovers in Chromium at desktop and narrow widths; confirm the existing visual design and no unintended layout overflow.
- Confirm the final build check is clean. No live SAP writes or QAS deployment are included.
