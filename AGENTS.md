# Project Architecture Rules

- Notification list behavior uses normalized fields, while table display retains the complete SAP response and derives columns from active API configuration plus live response keys, so new SAP fields appear without disrupting filters or edit flows.
- Work Order creation overlays current visible form values onto the active API configuration's complete body template, preserving configured SAP-only fields and array row metadata.
- Work Order display behavior uses only live SAP API rows, normalizes fields for filters/charts/navigation, retains each complete SAP row, and derives table columns from active API configuration plus live response keys; detail routes hydrate headers, operations, and components from the configured live Work Order detail GET API.
- SAP middleware forwards explicitly configured payloads for every HTTP method, including GET, because DAM detail endpoints can require JSON GET bodies; requests without a payload remain bodyless.
- Work Order changes use the active PUT endpoint's complete configured body shape, overlay current live form values without adding hardcoded SAP keys, and interpret SAP status from response rows.