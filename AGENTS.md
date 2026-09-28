# Project Architecture Rules

- Notification list behavior uses normalized fields, while table display retains the complete SAP response and derives columns from active API configuration plus live response keys, so new SAP fields appear without disrupting filters or edit flows.
- Work Order creation overlays current visible form values onto the active API configuration's complete body template, preserving configured SAP-only fields and array row metadata.
- Work Order display behavior uses normalized fields for filters/charts/navigation while retaining each complete SAP row and deriving table columns from active API configuration plus live response keys.