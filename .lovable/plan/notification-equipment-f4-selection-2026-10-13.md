# Notification Equipment F4 Selection

## Goal
Make the Notification screen's Equipment (EQUNR) field a searchable list of equipment from the existing F4 API. Each entry shows the Equipment Code and Text (for example, `1561 - SPARE PARTS`). Picking one fills the related fields automatically.

## Changes
- Load Equipment options from the same active F4 API already used for Planning Plant and Maintenance Plant, reading the `equnr` list from the response. Values come only from SAP, kept in SAP's order, with extra spaces trimmed and blank codes skipped.
- Swap the plain Equipment text box for a searchable picker, because the list is long. Users can search by code or text. The selected code and its text both show in the field.
- Users can still type an equipment number by hand, and pressing Enter still runs the current lookup. A value that isn't in the list (a scanned QR code or an existing record's equipment, for example) stays visible and is never cleared.
- Picking an equipment runs the existing **Equipment Fetch in Notification** lookup for that code. It fills Functional Location, Planning Plant, Maintenance Plant, Planner Group and Work Centre exactly as pressing Enter does today.
- The Equipment field gets its own loading, error and Retry messages, so the rest of the form keeps working if the list fails to load.
- Create and Change keep sending only the equipment code in `EQUNR`. Save, Functional Location lookup, QR fill, the other F4 lists, the tabs and the Edit loading safeguards stay as they are.

## Validation
- Tests check that the F4 response accepts `code` as well as `value`, matches field names regardless of capitals, trims SAP padding and skips blank codes.
- A test checks that picking an equipment runs exactly one lookup for that code and fills the related fields without saving the Notification.
- A browser check with sample responses covers the list, search, picking, filled fields, a kept non-list value and the Retry message, with no live SAP writes.

## Technical details
- The shared F4 parser in `sapFunctionalLocationF4.ts` reads option codes only from a `value` key. The uploaded response uses `code`, so the parser will accept `code` as an equivalent key. Existing `value` responses keep working.
- Selection calls the existing `handleTechnicalObjectFetch('equipment')` path with the chosen code. That function will take an optional override value so it doesn't depend on React's pending state update.
- The picker is built from the existing Popover and Command parts.
