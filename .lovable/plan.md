# Notification Technical Object Fetch

## Goal
Connect the configured **Equipment Fetch in Notification** POST API to the existing Notification form. Pressing Enter in **Equipment (EQUNR)** will fetch the technical-object details and fill the related form fields without submitting or creating the notification.

## Changes
- Add a focused Notification technical-object fetch helper that:
  - loads the active API, SAP system, and middleware settings;
  - uses the configured POST endpoint and request template;
  - overlays `ACTION = FETCH`, `FETCH_TYPE = TECHNICAL_OBJECT`, the entered `EQUNR`, and the current `TPLNR` case-insensitively;
  - preserves configured key casing and any additional configured request fields;
  - parses the response without assuming a fixed wrapper or field order.
- On Enter in **Equipment (EQUNR)**:
  - prevent the form's normal submit behavior;
  - require at least the entered equipment number;
  - call only the technical-object FETCH configuration;
  - populate matching existing Notification fields from the response: Equipment, Functional Location, Planning Plant, Maintenance Plant, Planner Group, and Work Centre;
  - trim SAP-padded values before displaying them;
  - retain current form values when a response field is absent, while applying explicit returned blanks.
- Show the existing loading and success/error feedback patterns, without adding response tables or changing the page layout.
- Keep Notification Create, Change, GET list, QR fill, F4 selectors, nested Items/Causes/Tasks/Activities, and all unrelated APIs unchanged.

## Validation
- Add focused tests for configured payload preservation, case-insensitive overlays, response normalization, padded equipment values, blank response values, and SAP failure responses.
- Verify Enter in Equipment sends the FETCH request, fills the six related fields, and does not trigger Notification Save.
- Confirm existing Notification create/change tests and the preview build remain successful.

## Technical note
The existing form already has state setters for all response fields. The FETCH flow will use a separate active POST configuration so its four-field lookup payload cannot replace or alter the full Create Notification payload.
