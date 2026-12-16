# Project Architecture Rules
- Work Order Display and Change Withdrawn Quantity reads only WITHD_QUAN from loaded component rows in a read-only column; it never enters drafts or write builders, preserving Create and Change contracts.
- Work Order Display Component Purchasing renders only loaded component scalars and response descriptions in an isolated read-only view; it performs no extra lookups and never adds fields to write payloads.
- Scope Results Recording and Usage Decision table typography to `calibration-data-tables` in screen-only CSS so other modules and printed forms retain their existing presentation.
- Calibration Split valuation symbols use SAP LOWER_LIMIT/UPPER_LIMIT inclusively as response-only unit metadata; never overwrite valuation codes or extend Save payloads, so visual tolerance feedback cannot alter SAP writes.
- Calibration Test Equipment is an isolated on-demand TEST_EQUIPMENT read using the selected lot and existing operation context; validate reply identity and render ITEMS with stale-response guards to keep list, characteristic and write contracts unchanged.
- Prebundle React/DOM, JSX runtimes and SweetAlert; deduplicate React to prevent mixed instances.
- Size PWA precache for the bundle to prevent packaging failures.
- Notification/task status actions use isolated configured PUT transports, never Create/Change builders; top-level action/live-ID bodies, CSRF and affirmative matching action/notification/task results prevent unintended writes. Unconnected actions remain presentation-only.
- Notification Display and its Settings test share bounded GET transport without CSRF; preserve token behavior for other callers and middleware writes to retain SAP contracts.
- Notification read diagnostics expose only timing, configuration ID and status boundaries, never credentials, URLs or payloads; coalesced list reads and sequence guards prevent overlapping refreshes from overwriting newer state without changing SAP deadlines.
- Notification tabs share state/unique Breakdown IDs; start controls reuse date/time state to avoid duplicate values. Texts stay separate; relocate/hide render-only; unmapped fields read-only. Items/Causes sort numerically; Task/Activity serials follow display order with column fallbacks. Retain SAP IDs/links/request values.
- Notification list behavior uses normalized fields, while table columns are exactly the live SAP response keys in reply order (configured mappings supply labels only; used only when no rows exist), so the table never shows fields SAP did not return.
- Work Order creation overlays current visible form values onto the active API configuration's complete body template, preserving configured SAP-only fields and array row metadata.
- Work Order display uses only live SAP rows, normalizes filters/charts/navigation, retains full rows, derives columns dynamically, and hydrates details from the configured GET API.
- SAP middleware forwards explicitly configured payloads for every HTTP method, including GET, because DAM detail endpoints can require JSON GET bodies; requests without a payload remain bodyless.
- SAP middleware capture defaults to enabled with an explicit VERBOSE=false opt-out; correlated request/response, CSRF and error captures redact credentials in log copies only, keeping transport contracts unchanged and failures in logging isolated from forwarding.
- Work Order changes use only the Change Work Order PUT config (row-shaped, or AUFNR header with OPERATIONS/COMPONENTS arrays flagged OP_ACT/COM_ACT: CREATE if new, CHANGE if edited, else blank) (never action-wrapped PUTs sharing its endpoint), overlay live SAP values over template blank defaults and user edits over both, add no hardcoded keys, and interpret SAP status from response rows. Edit-screen boxes use Create-layout SAP names, so touched edits are translated through one alias table onto existing Change keys; otherwise edits are silently dropped.
- Notification creation overlays screen values (every shown box, blank included, plus the combined malfunction-start time) on its configured POST template, then projects onto `CREATE_NOTIFICATION_STRUCTURE` (plus configured scalar keys) and sends that projection unchanged, so saved template samples never reach SAP; technical-object FETCH selects configured templates by lookup origin, while Cause, Task, Damage, Activity, and Object Part F4 use the configured Notification POST template and SAP target-field metadata for dependent group/code selection.
- Notification Create requires an affirmative SAP business result and its exact notification number; never infer creation from HTTP 200, highest list IDs, synthetic records, or automatically replay uncertain POSTs, to avoid false success and duplicate SAP records.
- Create response aliases and bounded known-envelope unwrapping are isolated from request overlays; persistent redacted result views and synchronous submission guards diagnose uncertainty without changing SAP templates or replaying writes.
- Notification forms separate visible values from templates, retaining hidden requests. Headers use live rows/mappings and reject business flags to preserve status text without changing writes.
- Notification changes start from the active PUT endpoint's `CHANGE` template, overlay edits case-insensitively, then project onto `CHANGE_NOTIFICATION_STRUCTURE` (plus scalar keys present in the configured template) so SAP receives only its required contract; status comes from response rows.
- Functional Location create preserves configured fields; POST FETCH hydrates the form. Hidden master-data fields retain configured/live values for SAP requests.
- Task and Notification Release retain separate transports and action-scoped API candidates; duplicate candidates require an explicit dialog choice revalidated against current settings, preventing cross-action/environment writes without changing configurations.
- Notification Edit previews only a matching selected live SAP response immediately, then refreshes with one settings hydration; synchronous form-change and selection guards preserve user edits and their displayed baseline, while Save remains blocked until fresh SAP verification succeeds.
- Notification results share plain-text SweetAlert with separate refresh warnings; preserve focus and SAP contracts.
- Scope styles locally; Work Order UI drafts stay out of writes; Equipment Enter uses configured POST with stale-result guards.
- Edit task actions reuse isolated transports and verified saved task IDs; block dirty task rows and refresh only tasks to preserve other edits.

- Edit notification status actions reuse list transports and compact shared confirmations; require verified clean saved records, serialize Save/task actions, and guard readback by record/location identity to preserve edits.
- Gate pass RGP and NRGP share the Requisition Letter SAP configs but every lookup, report and write filters/sends GP_TYPE explicitly (NRGP requires SAP's GP_TYPE=NRGP and omits return date), so one type can never read or modify the other.
- The read-only Work Order detail API is identified by a GET to a */workorder/order address (not by its name), because Release/Completion/Change writes share that address with POST/PUT and user-chosen names vary.
- After an affirmative Change Work Order reply, the Edit screen re-reads the order and compares only the header fields the user touched; SAP can report success without applying changes (e.g. TECO orders), so success is shown only when the readback matches and nothing is resent.
- Work Order Component Fetch uses ACTION=COMPONENT_FETCH; nine purchasing fields share component-only aliases for Create/Change writes with matching-material drafts and live baselines. Other popup metadata remains screen-only; Operations/Services contracts stay separate.
- The Create Measurement Document API is identified by a POST to a */mes_document/doc address (not by name); success requires STATUS=TRUE plus a document number in MSGTXT, never HTTP 200 alone.

- The Measuring Document Display API is identified by a GET to a */mes_document/doc address (not by name); an all-blank reply row means not found, never an empty document.
- The Measuring Point Fetch API is a GET to */mes_document/doc whose body template wraps fields in a `get_data` object; Document Display is the same address without it, so the two are told apart by template shape, not name.
- Gate Pass (ZPM_RGP/ZPM_NRGP) configs are picked by exact name 'Gate Pass <type> <action>'; non-Report actions fall back only to the same type's active Report connection (shared SAP address), never the other type. Writes succeed only on success="true" with a matching gpType, never retried.
- Order Confirmation fields are placed into SAP IW41 sections by SAP key via `orderConfirmationLayout` (unknown keys go to Additional), so layout never drops or adds configured fields.
- Gate Pass Report config is identified by exact name 'Gate Pass <type> Report' and always sends GP_TYPE_FROM=[screen type]; rows count only when SAP replies success=true.
- SAP settings writes go through `withDemoAdmin`, which restores the demo-admin account for the Admin demo role and retries once on refusal, because demo logins otherwise lack the signed-in admin the database requires.
- The Order Confirmation Mass Fetch API is identified by ACTION=MASS_FETCH in its POST body template (fallback: POST to */dam/iw41/confirmation named Mass Fetch), not exact name; when absent the older display API is used.
- The Order Confirmation Mass Create API is identified by ACTION=MASS_CREATE in its POST body template (not by name); Save sends only selected lines in CONFIRMATIONS, succeeding only when every reply row has STATUS=TRUE.
- The Order Confirmation Mass Cancel API is identified by ACTION=MASS_CANCEL in its POST body template (not by name); it sends RUECK/RMZHL of ticked lines and succeeds only when every reply row has STATUS=TRUE.

- The Notification detail fetch API is identified by an active PUT to */notification/notification whose body template has QMNUM and no ACTION (action PUTs share the address); Edit/Display load and Save verification use it, falling back to the list GET when absent.
- Notification Create and Change both send header BUKRS from the displayed Company Code, ITEMS.DAMAGE_ITEM_SORT (item serial, unpadded) and CAUSE.CAUSE_SORT_NO (cause serial, 4-digit), because SAP needs them to link damage items and causes.

- User Management roles confirmed by SAP persist in the um_roles table via savedRoles (SAP has no role-list API) and merge with SAP user role codes; RolesTab/RoleDialog configure roles, RoleScreenPermissions derives unique screens from sidebar navSections, and userManagementRoles validates immutable codes and isolated permission edits; these drafts never grant authenticated access or change demo RBAC.
- Pinned (sticky) table headers take their background from the `table thead th.sticky` rule in index.css, not from per-cell classes or inline styles, because the app-wide Fiori header rule sets `background ... !important` and would otherwise let scrolled columns show through the frozen block.

# API Settings
- Gate Pass detail rules: see `src/lib/AGENTS.md` to prevent incomplete records enabling actions.
- Gate Pass Display explicitly opts into GET records with only an RL number; approval reads still require a GP number, and request bodies stay USERID-only to preserve action contracts.
- Gate Pass item detail columns are opt-in for Display and excluded from the separate printable form; retain optional response-only item values without extending SAP write bodies.
- Requisition dashboards reuse RL Display reads; exact child permissions.
- Each API has no Settings tab; resolveConfig always takes SAP host/client/credentials from the active SAP System and proxy URL/secret from Middleware Configuration (only timeout stays per-API), so stale per-API overrides cannot misroute requests.
- Gate Pass dashboards read only their type's Report API; exact child permissions.
- Lazy routes; `confirmDialog` for confirms.
- Cancel Confirmation prefers an isolated ACTION=CANCEL_CONFIRMATION PUT with a required reason and selected operation/counter pairs, checking SAP result identities before refreshing; legacy MASS_CANCEL remains separate so other confirmation screens keep their contracts.
