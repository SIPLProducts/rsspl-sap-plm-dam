# Leave Required End Date empty on Notification Create

## Requested behavior
Required End Date starts empty when opening Notification Create. Users can select or clear a date manually. Keep existing validations and other functionality unchanged.

## Targeted changes
1. In `src/pages/CreateNotification.tsx`, initialize `reqEndDate` to an empty string rather than today's date.
2. In `src/lib/notificationDateDefaults.ts`, exclude `LTRMN` from automatic date defaults so the configured-field defaulting path cannot insert today's date either.
3. Keep the existing date picker, manual change handler, SAP payload mapping, and Edit/Display hydration unchanged. Preserve SAP priority timing responses triggered by the user's priority selection; these are separate from initial-load defaults.

## Verification
- Add regression coverage for a blank Required End Date on Create, manual selection and clearing, and no automatic `LTRMN` default.
- Check other date defaults and existing Notification validations and request contracts with relevant tests.
- Check the running Create screen and the latest build results.

## Scope
No database, middleware, SAP request structure, other screens, or deployment changes.
