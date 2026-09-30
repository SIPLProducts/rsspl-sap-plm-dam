# Functional Location Fetch in Notification

## Goal
Allow users to enter a Functional Location and press Enter on the Notification screen. The app will call the configured **Functional Fetch in Notification** POST API and fill the related Notification fields from the live SAP response.

## Implementation
- Reuse the existing technical-object FETCH flow and its configured request template.
- Select the active POST configuration for **Functional Fetch in Notification** when the lookup starts from Functional Location; retain the existing Equipment configuration for Equipment lookups.
- On Enter in Functional Location:
  - Prevent the normal Notification Save action.
  - Require a Functional Location value.
  - Send the configured payload with `ACTION` and `FETCH_TYPE` overlaid for the lookup, the current `TPLNR`, and the current `EQUNR` (blank when no equipment is entered).
  - Preserve configured key casing, wrapper structure, and any additional configured request fields.
- Dynamically parse direct or wrapped SAP responses and populate returned values for Functional Location, Equipment, Planning Plant, Maintenance Plant, Planner Group, and Work Centre.
- Trim SAP-padded values, apply explicit blank response values, and leave a field unchanged when SAP omits that field.
- Keep Enter in Equipment working through its existing API configuration.
- Keep Notification Create, Change, Display, QR fill, F4 selectors, nested sections, Save, and all unrelated APIs unchanged.

## Validation
- Add focused coverage for selecting the correct Functional Location versus Equipment API configuration.
- Cover a Functional Location-only payload (`EQUNR` blank), case-insensitive configured keys, additional configured fields, the supplied success response, wrapped responses, explicit blanks, and SAP errors.
- Verify in the Notification screen that Enter in Functional Location fills the returned fields and does not save the Notification.
- Confirm existing Notification tests and the preview build remain successful.

## Technical note
The current shared response normalizer and field setters already support the supplied response keys. The change will separate configuration selection by lookup origin and add an Enter handler to the Functional Location field, avoiding any hardcoded endpoint or SAP business value.