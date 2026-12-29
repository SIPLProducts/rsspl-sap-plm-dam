# Align Open and Cancel buttons

## Scope
Update the number-entry cards for Change and Display Work Order and Change and Display Notification. Both shared screens already have Cancel and Open buttons, but they currently appear on separate rows.

## Changes
- Place **Open on the left** and **Cancel on the right**, on one aligned row beneath the number field.
- Give Open 75% and Cancel 25% of the available button width, excluding the spacing between them.
- Keep equal button heights, a consistent gap, the existing primary Open style and outlined Cancel style.
- Keep the same layout on phone and desktop without horizontal overflow.
- Leave headings, number fields, other screens and all SAP integrations untouched.

## Preserve behavior
- Open remains the submit button, disabled when the number is blank, and opens the entered number in the selected mode.
- Enter in the number field continues to submit as before.
- Cancel remains a non-submit button using existing previous-page navigation and the module-list fallback for direct entry.
- No changes to field bindings, number handling, validations or API mappings.

## Technical details
Change only the button markup in `src/pages/WorkOrderNumberEntry.tsx` and `src/pages/NotificationNumberEntry.tsx`. Use a two-column grid with a 3:1 ratio and a small gap; make both buttons fill their columns.

## Verification
- Check all four entry screens on desktop and phone in Light, Dark and Glass themes for alignment, the 3:1 button-width ratio and no overflow.
- Exercise blank-number disabling, Open by click and Enter, and Cancel navigation, including direct-entry fallback.
- Run relevant navigation tests and check compilation.

No publishing, QAS deployment, database changes or SAP writes are required.
