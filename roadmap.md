# Roadmap
- [x] Add Select All and accessible record checkboxes to Order Confirmation; 51 related tests and signed-in controlled-response desktop/mobile checks verify individual, multiple, all, partial and cleared selections, no selection-triggered writes, and the exact selected MASS_CREATE records. Existing cancellation, Actual Data, frozen-column and SAP request contracts remain unchanged; no live SAP write was performed.
- [x] Add editable current-default Reference Date/Time to Work Order Technical Completion and submit dynamic AUFNR, QMNUM, TECO_REF_DATE and TECO_REF_TIME; 51 related tests and signed-in controlled-response desktop/mobile checks verify edited values, exact one-PUT payload, duplicate prevention, Cancel, missing-notification blocking, SAP result/refresh and clean layout. Existing action selection and response handling preserved; live SAP remains unverified.
- [x] Automatically fetch and display Measuring Points on Initial-screen Equipment F4 selection or manual Enter/blur; 38 focused tests and signed-in controlled-response desktop/mobile checks verify current-Equipment requests, chosen-point details, reused results without duplicate calls, blank input, retries, late/dismissed replies, and unchanged simulated Save fields. Live SAP remains unverified.
- [x] Verify Initial Measuring Document Equipment-based Measuring Point F4; clear stale point/position on Equipment changes. 35 focused tests and signed-in controlled-response desktop/mobile checks verify two Equipment-specific point lists, selection, blank Equipment blocking, reopen, error/empty retry, late replies, required-point validation and a simulated Save excluding Equipment. Existing lookups/mappings preserved; live SAP remains unverified.
- [x] Add optional Equipment F4 above Measuring Point in Create Measuring Document; focused tests verify lookup context, returned equipment, stale-response guards and unchanged Save values. Signed-in controlled-response desktop/mobile flow verifies F4 → point selection → Continue → simulated Save and displayed document number, without adding Equipment to Save. Live SAP remains unverified.
- [x] Show response-only WITHD_QUAN in Change Work Order Components beside Requirement Quantity; 58 focused tests and signed-in controlled-response desktop/mobile checks verify read-only per-row values, zero, decimal strings, Create exclusion and a simulated Save excluding WITHD_QUAN while retaining an adjacent edit. Existing Display and SAP mappings unchanged; live SAP unverified. Broader component-column test retains an unrelated pre-existing Movement Type expectation failure.
- [x] Bind Cancel Confirmation Description to each mapped API description; 16 focused tests and signed-in controlled-response desktop/mobile checks verify distinct descriptions, blank missing values, row selection and unchanged FETCH_DISPLAY/CANCEL=X lookup. Other screens and cancellation contracts unchanged; no live SAP cancellation attempted.
- [x] Show Display-only component Withdrawn Quantity from WITHD_QUAN; eight focused tests and signed-in controlled-response desktop/mobile checks verify per-row values, zero, decimal strings, missing values, scrolling, unchanged GET and absent Create/Change columns. Live SAP response unverified; two pre-existing extra-column test failures remain unchanged.
- [x] Submit nine highlighted component purchasing fields in Create and Change; 90 focused tests and signed-in controlled-response browser checks verify both saves, second-row edits/clears, returned values, material isolation, zero/blank flags and mobile Purchasing view. Saved APIs and Operations/Services unchanged; live SAP persistence unverified. Two broader tests retain pre-existing service-account/operation-padding expectation failures.
- [x] Add Work Order Display Component Purch. view for nine pricing/purchasing fields and returned descriptions; 18 focused tests and signed-in controlled-response desktop/mobile checks verify values, scrolling, General Data return, unchanged popup and one unchanged GET. Eight additional popup regressions pass; an existing lookup test expects headers without the previously added ngrok header and fails unchanged. Missing descriptions stay blank; live SAP remains unverified.
- [x] Populate Component Category purchasing/pricing boxes from Component Fetch response-only metadata; focused tests and controlled-response browser checks verify late replies, retained edits and material replacement. SAP configurations, table mappings and writes unchanged; live SAP remains unverified.
- [x] Show tick/cross valuation in Calibration Split rows using inclusive SAP LOWER_LIMIT/UPPER_LIMIT; 33 focused tests and signed-in controlled-response browser checks verify tick/cross updates and unchanged SPLIT and Save/Submit contracts. Live SAP remains unverified.
- [x] Fix only Gate Pass Display letter-only list records, status fallback and RL-number lookup; 29 focused tests pass. Signed-in supplied-response browser checks verify 6 RGP and 1 NRGP records, View/Continue, item values, USERID-only GET and disabled Print; approval reads, writes, reports and print gating preserved. Live SAP remains unverified.
- [x] Connect Cancel Confirmation CANCEL_CONFIRMATION PUT, reason entry, exact selected-operation payload and SAP result display; 18 focused tests and signed-in supplied-response desktop/mobile checks verify one selected-line PUT and refreshed list. Existing MASS_CANCEL fallback preserved; live SAP write not attempted.
- [x] Add isolated Results Recording and Usage Decision calibration pages matching the Excel, with filterable lot tables, characteristic/single-value details and unconnected Save/Submit controls; preserve Certificate and existing SAP integrations. Focused tests verify supplied-data drill-down and entry; browser checks verify both pages at 933px and 390px, typed Plant, DD-MM-YYYY dates and unconnected-action handling.
- [x] Connect documented Results Recording and Usage Decision reads and verify both pages; 24 focused tests pass and signed-in test-user checks with supplied SAP replies verify exact requests, lot drill-down, date conversion, deferred Result Recording View, code selection, disabled writes, mobile layout and persistent SAP errors. Live SAP is not verified.
- [x] Recheck the attached Excel: display columns and sample values are present, but no populated RESVAL JSON or UD_CODES entries.
- [ ] Finish recorded-result and usage-decision-code mapping — blocked on populated SAP RESVAL and UD_CODES response field names; do not treat spreadsheet examples as live SAP records.
- [ ] Connect Calibration Save/Submit — blocked until SAP write contracts are supplied.
- [x] Connect user-scoped Gate Pass GET to RGP/NRGP Display and three approval screens; 48 focused tests and signed-in controlled-response checks verify eight screens, one USERID-only GET, exact type isolation, nested stage mapping, selected details, Back and no-data handling. Writes/reports unchanged; live SAP remains unverified.
- [x] Integrate Calibration certificate Plant F4 using the existing GET approval API; 14 tests pass and signed-in supplied-response browser checks verify code/name search, leading zeros, manual entry, one lookup GET and unchanged print gating. Live SAP remains unverified; other screens/settings unchanged.
- [x] Fix SAP loading indicators across Work Orders, Notifications, Order Confirmation and Measuring Documents; central request tracking includes settings reads and separate Work Order GET-body transport, full response cleanup, and popup-visible badge. Signed-in test-account browser checks with delayed controlled replies verified all four groups and error cleanup; live SAP success remains unverified.
- [x] Restrict Gate Pass and Requisition Letter number entry across both types to 10 digits, including paste and report ranges; 20 focused tests pass and Admin demo browser checks passed across 18 entry screens and both reports. SAP contracts unchanged; existing Create mapping test still fails because its expected item omits equipment/material-type keys.

- [x] Reorganize RGP/NRGP requisition letters into dashboard and five individual sidebar screens; remove option cards and expose granular role permissions without changing SAP contracts. 36 focused tests pass; Admin demo walkthrough verified live RGP/NRGP lists, filtered record Display, child pages, selectable HOD permissions and mobile layout. No SAP writes or role assignment saves performed.

- [x] Add a presentation-only Release action to the Work Orders list (selected-order toolbar with row checkboxes) and the Edit header beside Save/Cancel; button stays disabled with "SAP action is not connected" until a Work Order Release API is configured. 452 tests pass; connected screens unchanged, no SAP requests sent.
- [x] Add a presentation-only Technical Completion button beside Release on the Work Orders list toolbar and the Change Work Order header; disabled with "SAP action is not connected", no SAP requests until a TECO API is provided.
- [x] Connect Work Order Release API: active POST /dam/workorder/order config identified by the `release` root key in its body template (separate from AUTO/KEY lookups); dynamic aufnr from the selected/displayed order, CSRF pre-fetch, confirmation dialog, MSGTXT shown verbatim in a SweetAlert popup, list refresh after release with separate refresh warning. New sapWorkOrderRelease tests cover config selection, payload overlay, and success/failure/empty business results. Live SAP writes not performed from sandbox.
- [x] Connect Work Order Technical Completion API: active PUT /dam/workorder/order config identified by the `TECHCOMPLETED` root key in its body template (separate from the CHANGE template and POST lookups); dynamic AUFNR from the selected/displayed order, CSRF pre-fetch, confirmation dialog, MSGTXT shown verbatim in a SweetAlert popup, list refresh with separate refresh warning. New sapWorkOrderTechComplete tests cover config selection, payload overlay, and success/failure/empty business results. 470 tests pass. Live SAP writes not performed from sandbox.

- [x] Integrate configured Work Order Equipment Enter POST lookup. Verified active saved AUTO.EQUNR API, five populated fields in Create/Edit, race guards, controlled single POST/PUT Save and readback, UI-only exclusion, metadata and three widths; eight focused tests pass and build OK. Live private SAP lookup remains unverified.

- [x] Unlock reference Work Order Edit fields/tables with isolated UI-only drafts. All 440 tests pass; controlled browser verified editable reference fields, Costs/Key figures/Partner/Objects Add and entry, tab retention, three widths, single POST/PUT, original update ID, metadata and saved readback. UI-only entries excluded from requests; Create unchanged. No live SAP writes.

- [x] Match Work Order Create/Change to SAP reference: central header, ten tabs, supported field grouping and scoped styling. Controlled browser verified three widths, tab retention, Add/remove, single POST/PUT, metadata and saved readback. Unsupported tabs disabled; no live SAP writes.

- [x] Connect Notification Release/Complete in Edit header and verify parity with Display list; 428 regression tests pass. Controlled browser verified four exact single PUTs, CSRF, dynamic messages, refreshed SAP statuses, dirty-edit blocking and narrow layout with zero page errors. Existing contracts and task actions preserved; no live SAP writes.

- [x] Show existing Notification date/time as Start Date/Time and move Effect beside Reported By; 420 tests pass and build OK. Calendar selection, seconds, wide/narrow layout and tab retention verified in the browser; controlled Create/Edit tests verify hydration and request values. Configured contracts preserved; no live SAP writes.

- [x] Move Breakdown Duration from Start / End to beside Breakdown Indicator; 418 tests pass, build OK, live screen placement and entered-value tab retention verified in wide/narrow layouts. Controls and SAP contracts unchanged; no live SAP writes.

- [x] Redesign Work Order Create/Edit presentation to match Notification; 399 tests passed and build OK. Controlled Create/Edit verified configured fields, tabs, Add/remove, preserved row metadata, one POST/PUT and saved readback, with clean 390/989/1440 layouts and no browser errors. Work Orders list and SAP modules unchanged; no live SAP writes.

- [x] Move Release Task and Complete Task into Edit Tasks; verified saved IDs, confirmations, API selection, dirty-task protection and task-only refresh preserved. All 397 checks pass; controlled browser verified cancellation, exact single PUT per action, status readback and retained unrelated edits. No live SAP writes.

- [x] Redesign Notification Create/Edit and all tabs visually; 387 regression tests passed, build OK. Controlled all-tab checks verified F4 detail loading, Add/remove, retained edits, original serial IDs, one POST + one PUT and saved readback; 390/989/1440 layouts show no workspace overflow or browser errors. No live SAP writes.

- [x] Remove the Additional Notes field from Notification Create/Edit presentation and its screen-only state; 387 tests and build OK. Controlled Create/Edit verified Subject shows only Long Text with no notes control or wording, identical configured request keys, one write each carrying edited values and live Long Text, and no browser errors. No live SAP writes.
- [x] Fix Notification Add schema recovery and prevent unusable Edit rows; 383 tests and build OK. Controlled Create/Edit verified Cause additions, row edits, serials, single saves/readback, and unchanged IDs/contracts; missing Change sections recover read-only fields and block empty Add rows. No live SAP writes.
- [ ] Enable Cause/Task/Activity additions for the currently saved Change Notification API — its CHANGE body has only header fields, despite array field mappings. Requires an SAP-supported Change row template; do not invent or replace its write contract.

- [x] Add display-order serials to Tasks/Activities; 373 tests passed and build OK. Controlled Create/Edit verified read-only sequential numbers, automatic add/remove renumbering, existing labels, correct row edits, unchanged original request IDs/metadata and saved UI readback. No live SAP writes.

- [x] Verify sequential Items/Causes display numbering, numeric sorting and unchanged API IDs/links; 369 tests passed, build OK. Controlled Create/Edit verified sorting, read-only serials, deletion, original API identifiers/metadata and saved readback. No live SAP writes.

- [x] Add Breakdown Indicator beside Description in Notification using shared MSAUS state and unique control IDs; 366 tests passed, build OK. Controlled Create/Change verified synchronized controls, checked/unchecked API payloads and readback, preserved unrelated fields, clean wide/narrow layouts and no browser errors. No live SAP writes.

- [x] Match SAP Notification header rows/labels with live number and full status text; 364 tests passed and build OK. Controlled Create/Edit verified blank Create fields, live exact number/full status, aligned stacked rows, business-flag exclusion, remaining tabs, retained edits and single-save/readback behavior. Screenshots checked; no browser errors or live SAP writes.

- [x] Remove Notification Dates tab/content only; 359 tests passed and build OK. Controlled Create/Edit verified five remaining tabs, shared fields, retained edits, one write each/readback and configured date/time request values preserved. Screenshots checked; no browser errors or live SAP writes.

- [x] Remove only Notification Location data tab/content; 358 tests passed and build OK. Controlled Create/Edit verified six remaining tabs, visible reference fields, retained edits, one write each/readback, configured location values and live maintenance plant in Change preserved; original blank Create maintenance-plant overlay unchanged. Screenshots checked; no browser errors or live SAP writes.

- [x] Remove only the Notification Malfunction Effect tab/content; 357 tests passed and build OK. Controlled Create/Edit verified all remaining tabs, retained edits, exact single writes/readback and preserved effect/availability configured request values; screenshots checked and no browser errors. No live SAP writes.

- [x] Remove Notification Additional API Fields and File Attachment presentation only; 357 tests passed and build OK. Controlled Create/Edit saves verified hidden configured values preserved, one write each, readback and tab retention; screenshots show clean remaining layout, notes, short/long text and unchanged Order/status summary. No browser errors or live SAP writes.

- [x] Hide only Assembly, Department Responsible, User Responsible, and Defect Type in Notification Create/Edit; 356 tests passed and build OK. Controlled Create/Edit checks verified clean screenshots, hidden configured values preserved in one write each, unchanged Description/Long Text, Notification Date and toolbar, tab retention and readback; no browser errors or live SAP writes.

- [x] Move Notification QMTXT beside Assembly and present existing LONG_TEXT as a Subject textarea; notes, payload builders and Edit guards preserved. All 354 tests passed; controlled Create/Edit checks verified separate values, one write each, tab retention and readback, with clean screenshots and no browser errors; build OK. No live SAP writes performed.

- [x] Clean Notification/task confirmation popup only: removed app-added SAP wording and redundant single-API details; multiple-API choice preserved. Browser screenshots verified clean confirmations and controlled record/task flows verified unchanged payloads, CSRF, one PUT each, final dynamic messages and task readback; 351 tests passed and build OK. No live SAP writes performed.

- [x] Resolve preview null-useEffect crash from mixed dependency generations: prebundle React renderer entries and SweetAlert together and deduplicate React; fresh load and reload rendered Dashboard without browser errors, 351 tests passed and build OK. SAP functionality unchanged.

- [x] Replace Notification action result cards with dynamic message-only SweetAlert popups; confirmations, API choice, selected IDs, transport and refresh guards preserved. All 351 tests passed; controlled browser record/task flows verified single exact PUTs, message-only results, dismissal and task status readback. No live SAP writes performed.

- [x] Optimize Notification Display → Edit: immediate matching SAP preview, one settings hydration, original multi-item rows retained, background refresh with synchronous edit/selection guards and failure-safe Save protection. All 341 tests passed; controlled browser checks showed selected data in under 100 ms before delayed SAP read, edits retained across headers/dynamic fields/Items/Causes/Tasks/Activities, and early Save blocked. No live SAP writes performed.

- [x] Fix separate Notification/Task Release API selection: action-scoped current/shared-system candidates, explicit duplicate choice and stale-choice protection; 331 tests passed and controlled browser checks verified exact separate dynamic PUT payloads, CSRF, one write per action and task readback. Live SAP writes were not performed.

- [x] Enable complete redacted middleware logging by default with explicit opt-out; correlated requests, SAP responses, CSRF and errors verified with 322 passing regression tests, syntax check and real HTTP route checks against controlled SAP replies. Transport contracts unchanged.
- [ ] Confirm production full middleware capture — requires replacing server.js on the user's server, setting VERBOSE=true if previously false, restarting the middleware, and checking the startup mode and next API call. No live SAP write replayed.

- [x] Fix Create confirmation recognition and persistent redacted result presentation: supported camelCase/known envelopes, wrong-action/conflicting-ID rejection, synchronous submission guard; supplied flat success shape and complete configured payload verified. Controlled all-tab browser checks passed for success/exact-number readback, SAP rejection and unconfirmed value retention with one POST; 309 tests passed and preview build clean. Templates and deadlines unchanged.
- [ ] Identify original production Create warning trigger — requires the failing form POST response/configuration comparison; supplied successful Settings response is already recognized, and differs from the form's entered record. Use new SAP response details without replaying uncertain POSTs.

- [x] Audit recurring Notification Display failure: deployed bundle already shares Settings/Display GET transport and bounded deadlines; add safe boundary diagnostics, unsaved-test-settings warning and overlapping-read protection; controlled Retry/table/task-dialog/request-parity checks passed, all 296 tests passed and preview build is clean. No SAP payloads or deadlines changed.

- [x] Connect selected live Task Release with configured PUT, dynamic notification/task IDs, CSRF checks, matching SAP results, confirmation and refreshed Tasks popup; 289 regression tests and controlled Release/Complete browser checks passed, including cancellation, exact single PUT, successful task readback and failed-refresh warning.
- [ ] Verify Task Release against live SAP — read-only connectivity probe returned HTTP 000; requires reachable SAP and a user-approved notification/task; example IDs are not write authorization.

- [x] Connect selected live Notification Task Complete with dynamic notification/task IDs, CSRF validation, matching SAP result, confirmation and refreshed task collection; 270 regression tests and controlled browser checks passed for cancellation, exact single PUT, successful task readback and failed-refresh warning; preview diagnostics are clean.
- [ ] Verify Task Complete against live SAP — read-only connectivity probe returned HTTP 000; requires connectivity and a user-approved notification/task; supplied example IDs are not write authorization.

- [x] Connect selected Notification Complete using configured PUT settings, dynamic selected ID, validated CSRF, matching SAP confirmation, response display and GET readback; controlled browser checks passed for cancellation, exact single PUT, successful readback and failed-refresh warning; 251 regression tests passed and preview build is clean.
- [ ] Verify Complete against live SAP — requires reachable SAP and a user-approved test record; the supplied example ID is not write authorization.

- [x] Connect selected Notification Put in Process to configured PUT settings with dynamic ID, CSRF validation, SAP response and table refresh; controlled confirmation/cancellation, exact single PUT, successful readback and failed-refresh warning verified; correct status badge labels to match SAP statuses and list filters.
- [ ] Verify Put in Process against live SAP — private endpoint probe returned HTTP 000; requires working connectivity and a user-approved test record; supplied sample ID is not write authorization.

- [x] Connect selected Notification Reset Deletion Flag with configured PUT settings, dynamic selected ID, CSRF validation, SAP response display, and GET readback; controlled success and failed-refresh browser flows passed, 220 regression tests passed, and preview build is clean.
- [ ] Verify Reset Deletion Flag against live SAP — blocked by private endpoint connectivity (read-only probe returned HTTP 000) and requires a user-approved test record; the supplied example ID is not write authorization.

- [x] Connect selected Notification Set Deletion Flag using configured PUT settings, dynamic selected ID, verified CSRF, SAP result display and GET readback; controlled browser checks passed for success and failed readback, 205 regression tests passed, and preview build is clean; Postpone and deferred actions are preserved.
- [ ] Verify Set Deletion Flag against live SAP — requires working private endpoint connectivity and a user-approved test record; no live write authorized.

- [x] Add UI-only selected Notification/task action toolbars; controlled browser checks verified selection, dialogs, filter clearing and zero SAP writes; 179 tests passed and preview build clean.
- [x] Connect selected Notification Postpone with the configured PUT endpoint, live selected ID, verified token handshake, SAP result display and refreshed NOPO status; controlled browser flow passed without duplicate writes or changes to other actions.
- [ ] Verify Postpone against live SAP — blocked by private endpoint connectivity (read-only probe returned HTTP 000); no live write attempted.
- [ ] Connect other Notification/task status actions later — deferred by user; their action methods remain unconfirmed.

- [x] Fix Notification Display request parity, timeout wording, API test timing and reference-field duplicates; controlled list/dialog/Create/Change/8-tab checks passed with preserved row metadata, accurate delayed-response timing, 175 passing tests and clean preview build.
- [ ] Confirm the production Notification Display timeout cause and live readback — blocked by unavailable failing production request timing/middleware evidence and private SAP connectivity; compare the new Request details from Display and the successful Settings test to locate the failing boundary. Deployed shared transport is confirmed current; no permanent production fix or live SAP success is claimed.

- [x] Redesign Notification Create/Change to match SAP reference tabs and field groups; controlled Create/Change saves, F4 selections, tab retention, narrow layouts, and 167 tests verified; unsupported actions remain disabled.

- [x] Fix Notification Create false success, response parsing, payload validation, and duplicate retries; verify success/failure UI and Notification regressions with controlled responses.
- [ ] Verify one live SAP creation and exact-number UI readback — blocked by unavailable signed-in configuration access and missing agreed valid input for a safe SAP write; middleware health is reachable.

- [x] Integrate the configured Work Order Change PUT API with the uploaded 41-field request and dynamic SAP response.
- [x] Integrate the complete configured Notification Create POST payload, dynamic form fields, and SAP response.
- [x] Integrate the complete configured Notification Change PUT payload, edit fields, nested rows, and SAP response.
- [x] Fix the Work Order Change 403 by inheriting the active SAP host and verify the Postman-matching PUT request.
- [x] Fix the Notification Change payload mismatch by retaining configured blanks for untouched SAP display values.
- [x] Capture complete middleware request payloads and SAP responses safely in verbose mode.
- [x] Make `server.js` self-contained so the middleware needs no local helper module.
- [x] Update Functional Location creation to preserve the configured POST payload and parse the latest SAP response.
- [x] Display the configured Functional Location GET response, including dynamic nested equipment fields.
- [x] Present nested Functional Location equipment as a dynamic SAP-style row table.
- [x] Align Functional Location Display fields to the active Create API payload.
- [x] Integrate Enter-triggered Functional Location POST FETCH and show its Equipment data on the form.
- [x] Remove Functional Location FETCH response tables and populate the existing fields directly.
- [x] Integrate Enter-triggered Notification technical-object POST FETCH and populate related fields from SAP.
- [x] Integrate Functional Location Enter lookup through its separate configured Notification POST FETCH API.
- [x] Hide the selected Equipment, Functional Location, and Work Centre fields while preserving SAP values.
- [x] Integrate Notification Cause F4 group/code selection from the configured SAP POST response.
- [x] Remove static Notification form values while preserving configured SAP request templates.
- [x] Integrate Notification Damage F4 and verify Create/Change using the supplied response; private live SAP connection remains unverified.

- [x] Integrate Activity F4 selectors and Create/Change contract validation; supplied-response browser checks and all 160 regression tests pass.
- [ ] Verify Activity F4 against live SAP — blocked by private SAP endpoint reachability from the verification environment.

- [x] Integrate Object Part F4 selectors and verify selected Items values in Create/Change without altering Damage; supplied-response browser checks and 165 regression tests passed.
- [ ] Verify Object Part F4 against live SAP — blocked by private SAP endpoint reachability from the verification environment.
- [x] Show the Effect field beside End of Malfunction Date in the Notification screen and send the screen value instead of the saved template sample; 415 regression tests pass.
- [ ] Verify the Effect value against live SAP — blocked by private SAP endpoint reachability from the verification environment.
- [x] Connect Work Order Cancel Business Completion API: active PUT /dam/workorder/order config identified by the `CANCELBUSINESSCOMPLETED` root key in its body template (separate from the CHANGE and TECHCOMPLETED PUT templates); dynamic AUFNR from the selected/displayed order, CSRF pre-fetch, confirmation dialog, MSGTXT shown verbatim in a SweetAlert popup, list refresh with separate refresh warning. New sapWorkOrderCancelBusinessComplete tests cover config selection, payload overlay, and success/failure/empty business results. Live SAP writes not performed from sandbox.
- [x] Connect Work Order Business Completion API: active POST /dam/workorder/order config identified by the `BUSINESSCOMPLETED` root key in its body template (separate from the release POST and AUTO/KEY lookups); dynamic AUFNR from the selected/displayed order, CSRF pre-fetch, confirmation dialog, MSGTXT shown verbatim in a SweetAlert popup, list refresh with separate refresh warning. New sapWorkOrderBusinessComplete tests cover config selection, payload overlay, and success/failure/empty business results. Live SAP writes not performed from sandbox.
- [x] Hide MALFUNCTION_TPLNR and MALFUNCTION_EQUIPMENT from Notification Create/Edit presentation only via the shared hidden-header field set; configured values stay in Create/Change requests, endpoints, templates, actions and other fields unchanged. 491 tests pass, build OK, browser smoke check of the Malfunction data tab shows neither box with no page errors.

- [x] Match Roles and Role Screen Permissions to reference: create/edit dialog with immutable unique code, role table and live user counts, six-action grid and local audit events. 23 focused tests pass; normal Admin demo navigation verified create/edit, permission tab retention, audit and mobile overflow. UI-only, no SAP/auth writes.

- [x] Split Calibration into an isolated live ZM04 dashboard and Calibration Certificate child page; preserve six forms, SAP lookup and printing. Eight tests pass; signed-in test-user browser verified 22 live orders, filtering, selected-order navigation, live certificate Fetch, edit/reset, print view and mobile layouts.

- [x] Fix loaded-record Back navigation for both Gate Pass types, Requisition Letter Change/Display/HOD and Calibration; retain numbers and unsaved warnings. 28 focused tests passed; signed-in controlled-response browser checks verified nine loaded-record flows with no page errors. SAP contracts and services unchanged; no live SAP writes.

- [x] Remove automatic blank Material Details rows across Gate Pass and Requisition Letter RGP/NRGP Create/Change/Display/approval/print; non-printing Add Row in editable forms preserves read-only and remarks-only contracts. 32 focused tests passed; signed-in controlled-response checks verified 20 screens, additional-row entry, retained values and print hiding; no live SAP writes.

- [x] Keep Print grey and disabled until document data loads for Calibration, both Gate Pass types and both Requisition Letter types; disable again during lookup, after Back/reset or no data. 33 focused tests pass; temporary test-user/Admin demo browser checks confirm all six lookup screens’ disabled appearance and controlled Calibration successful printing followed by no-data blocking. No live SAP writes.
- [x] Add WEB_USER to both Requisition Letter Create payloads; 23 focused tests and signed-in intercepted-response browser checks verify WEB_USER=2000, each letter type, existing items/return-date rules, exact SAP message and return navigation. No live SAP writes or environment settings changed.
- [x] Update Requisition Letter HOD Reject to REJECTION_REMARKS; 22 focused tests and signed-in controlled-response checks verify RGP/NRGP payloads, required remarks, exact SAP message and refreshed REJECTED status. Approve/Revoke and Gate Pass unchanged; no live SAP writes.
- [x] Add current WEB_USER to Requisition Letter GET list/detail requests for both types; 49 focused tests and signed-in controlled-response browser checks verify WEB_USER=2001, type isolation and loaded records. Gate Pass and report APIs unchanged; live SAP not verified.
