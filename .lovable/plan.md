# Integrate nested Notification GET response into the list

## Goal
Use the configured live GET `/dam/notification/notification?sap-client=300` response to populate the existing Notifications list. Keep the edit screen and all unrelated behavior unchanged.

## Implementation
- Update the Notification response parser to support the supplied structure: top-level `notificationNumber` and `notificationStatus`, with notification data nested under `notification`.
- Map nested fields case-insensitively into the list's existing model, including type, description, functional location, equipment, planner group, planning plant, work center, maintenance plant, breakdown status/duration, reporter, priority, creator, dates, and times.
- Preserve support for the existing flat SAP response format so older or alternate SAP responses continue to work.
- Treat SAP zero dates/times as blank and preserve valid status codes directly from `notificationStatus`.
- Retain nested `items`, `cause`, `task`, and `activity` data during normalization, but do not add new list columns or change the edit screen, per the selected “List only” scope.
- Update the Get Notifications API configuration metadata and response preview to match the supplied response shape without hardcoding runtime records.

## Validation
- Add focused tests for the nested response, empty arrays, zero dates/times, numeric downtime, status mapping, and backward compatibility with flat responses.
- Verify the Notifications list loads the supplied response through the configured proxy and that existing search, filters, charts, pagination, refresh, and navigation remain unchanged.
- Confirm type checks and the preview build pass.
