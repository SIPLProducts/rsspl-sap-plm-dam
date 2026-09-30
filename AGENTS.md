# Project Architecture Rules

- Notification list behavior uses normalized fields, while table display retains the complete SAP response and derives columns from active API configuration plus live response keys, so new SAP fields appear without disrupting filters or edit flows.
- Work Order creation overlays current visible form values onto the active API configuration's complete body template, preserving configured SAP-only fields and array row metadata.
- Work Order display uses only live SAP rows, normalizes filters/charts/navigation, retains full rows, derives columns dynamically, and hydrates details from the configured GET API.
- SAP middleware forwards explicitly configured payloads for every HTTP method, including GET, because DAM detail endpoints can require JSON GET bodies; requests without a payload remain bodyless.
- SAP middleware verbose capture logs complete request/response data with credential-like fields redacted, while normal mode retains concise URL/status logs to avoid exposing production business data.
- Work Order changes use the active PUT endpoint's complete configured body shape, overlay current live form values without adding hardcoded SAP keys, and interpret SAP status from response rows.
- Notification creation starts from the active POST endpoint's complete configured body template, overlays screen values case-insensitively, preserves nested array metadata and configured key casing, and reads business status from the live response.
- Notification changes start from the active PUT endpoint's complete `CHANGE` template, retain configured blanks for untouched display-only SAP values, overlay actual edits case-insensitively, preserve configured casing and nested row metadata, and interpret SAP status from response rows.
- Functional Location create preserves configured POST fields; Enter-triggered POST FETCH hydrates the existing form directly without rendering separate response tables or changing the GET list.