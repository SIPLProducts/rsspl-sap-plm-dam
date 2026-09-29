# Dynamic Notification Create API integration

## Goal
Connect **Create Notification** to the active POST configuration for `/dam/notification/notification?sap-client=300`, show every request field from its configured payload, and submit the complete configured structure without hardcoded SAP values.

## Current state confirmed
- The active Create Notification configuration already contains the uploaded uppercase request template, including 22 header fields and the `ITEMS`, `CAUSE`, `TASK`, and `ACTIVITY` arrays.
- The current create screen exposes only part of the header and `ITEMS`; it does not expose `DOWNTIME`, required start/end times, malfunction end date/time, Cause, Task, or Activity rows.
- The current request normalizer rebuilds a fixed lowercase payload and therefore drops fields outside its fixed list and changes the uploaded payload shape.
- Current success handling expects `MSGTXT` or an array, while the supplied response is an object with `STATUS`, `MESSAGE`, `NOTIFICATION_NUMBER`, `NOTIFICATION_STATUS`, and `CREATED_BY`.

## Implementation
1. **Build from the active API configuration**
   - Resolve the active Create Notification POST endpoint through the existing SAP/API settings.
   - Start each request from its complete configured body template and overlay current screen values by matching field paths case-insensitively.
   - Preserve the configured key casing, array structure, unedited SAP-only fields, authentication, middleware settings, headers, CSRF flow, and retry behavior.

2. **Render the complete request contract**
   - Keep the existing Notification Details layout, IWERK/SWERK live selectors, QR prefill, validation, and existing fields.
   - Add configured controls for currently missing header fields such as `DOWNTIME`, `DESSTTIME`, `DESENDTM`, `ENDMLFNDATE`, `STRMLFNTIME`, and `ENDMLFNTIME`.
   - Keep the existing repeatable Items table and add repeatable Cause, Task, and Activity sections using the configured array fields and their reference-document labels.
   - Derive field availability, ordering, type, and payload paths from the active configuration so future configured fields appear without another hardcoded payload change.

3. **Handle the supplied response dynamically**
   - Parse object and array responses safely.
   - Use `STATUS` for success/failure, `MESSAGE` for user feedback, and `NOTIFICATION_NUMBER` directly for navigation and the created record.
   - Preserve compatibility with the existing `MSGTXT`/`NUMBER` response format without inserting static response values.

4. **Preserve unrelated behavior**
   - Leave Notification Change, Notification Display, list filters, QR behavior, attachments, styling, and all other modules unchanged.
   - Keep existing user-entered/edit values when configuration data loads or an option is not returned by an F4 lookup.

## Verification
- Add focused tests proving the complete configured template is retained, all header and nested array edits reach the POST body, key casing is preserved, and no configured fields are dropped.
- Test both the supplied object response and the existing SAP array response.
- Browser-check the complete Create Notification screen, add/remove rows in all four sections, submit the form, verify the outgoing POST payload, success message, and notification-number navigation.
- Confirm the full test suite, type checks, and preview build remain clean.

## Technical details
- Primary files: `src/lib/sapNotificationCreate.ts`, `src/pages/CreateNotification.tsx`, and focused Notification create tests.
- Reuse the existing recursive API-template/configuration utilities rather than defining another fixed list of SAP request keys.
- Update the active Create Notification configuration only if normalization is needed to match the supplied reference exactly; no credentials or endpoint values will be hardcoded in the application.
