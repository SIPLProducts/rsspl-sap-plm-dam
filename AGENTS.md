# Project Architecture Rules

- Vite prebundles React, both React DOM entries, JSX runtimes and SweetAlert; React/React DOM deduplication prevents mixed instances during preview updates.

- PWA precaching has an explicit asset-size limit accommodating the bundle to prevent Workbox packaging failures without changing SAP runtime behavior.

- Selected Notification actions use isolated, explicitly connected transports, never Create/Change builders; Task Release, Task Complete, Complete, Put in Process, Postpone, Set Deletion Flag, and Reset Deletion Flag use configured Notification PUT endpoints with top-level action/selected-ID bodies, verified CSRF handshakes and matching affirmative SAP results (including the selected task ID for task actions), while unconnected actions remain presentation-only to prevent unintended writes.

- Notification Display and its API Settings test share the same bounded GET transport without requesting a CSRF token; other callers and middleware write handshakes retain their token behavior to preserve existing SAP contracts.

- Notification read diagnostics expose only timing, configuration ID and status boundaries, never credentials, URLs or payloads; coalesced list reads and sequence guards prevent overlapping refreshes from overwriting newer state without changing SAP deadlines.

- Notification tabs share state and unique Breakdown IDs; Texts stay separate; hide only in rendering; unmapped fields stay read-only. Items/Causes sort numerically; Tasks/Activities number displayed order with display-only column fallbacks. Serials retain SAP IDs/links and request values.

- Notification list behavior uses normalized fields, while table display retains the complete SAP response and derives columns from active API configuration plus live response keys, so new SAP fields appear without disrupting filters or edit flows.
- Work Order creation overlays current visible form values onto the active API configuration's complete body template, preserving configured SAP-only fields and array row metadata.
- Work Order display uses only live SAP rows, normalizes filters/charts/navigation, retains full rows, derives columns dynamically, and hydrates details from the configured GET API.
- SAP middleware forwards explicitly configured payloads for every HTTP method, including GET, because DAM detail endpoints can require JSON GET bodies; requests without a payload remain bodyless.
- SAP middleware capture defaults to enabled with an explicit VERBOSE=false opt-out; correlated request/response, CSRF and error captures redact credentials in log copies only, keeping transport contracts unchanged and failures in logging isolated from forwarding.
- Work Order changes use the active PUT endpoint's complete configured body shape, overlay current live form values without adding hardcoded SAP keys, and interpret SAP status from response rows.
- Notification creation preserves its configured POST shape; technical-object FETCH selects configured templates by lookup origin, while Cause, Task, Damage, Activity, and Object Part F4 use the configured Notification POST template and SAP target-field metadata for dependent group/code selection.
- Notification Create requires an affirmative SAP business result and its exact notification number; never infer creation from HTTP 200, highest list IDs, synthetic records, or automatically replay uncertain POSTs, to avoid false success and duplicate SAP records.
- Create response aliases and bounded known-envelope unwrapping are isolated from request overlays; persistent redacted result views and synchronous submission guards diagnose uncertainty without changing SAP templates or replaying writes.
- Notification forms separate visible values from templates, retaining hidden requests. Headers use live rows/mappings and reject business flags to preserve status text without changing writes.
- Notification changes start from the active PUT endpoint's complete `CHANGE` template, retain configured blanks for untouched display-only SAP values, overlay actual edits case-insensitively, preserve configured casing and nested row metadata, and interpret SAP status from response rows.
- Functional Location create preserves configured fields; POST FETCH hydrates the form. Hidden master-data fields retain configured/live values for SAP requests.
- Task and Notification Release retain separate transports and action-scoped API candidates; duplicate candidates require an explicit dialog choice revalidated against current settings, preventing cross-action or cross-environment writes without changing saved configurations.
- Notification Edit previews only a matching selected live SAP response immediately, then refreshes with one settings hydration; synchronous form-change and selection guards preserve user edits and their displayed baseline, while Save remains blocked until fresh SAP verification succeeds.

- Notification action results share a plain-text SweetAlert presenter within any parent task dialog, with separate refresh warnings, preserving modal focus and SAP action contracts.

- Notification Create/Edit visual styling is scoped to `.notification-screen` and its dedicated stylesheet; keep shared controls and SAP logic unchanged so other modules retain their presentation and contracts.
