- Cancel Confirmation reads via the Cancel Display API (active PUT on */dam/iw41/confirmation, ACTION=FETCH_DISPLAY with CANCEL=X, fallback name "cancel display"), falling back to Mass Fetch; Display excludes it.
# Notification row schemas
- Notification array presentation and Add share `notificationArraySchema`; recover missing columns from mappings/live/Create fields without extending the active write template. Only template-supported fields are writable and usable rows can be added, preventing silent value loss.

# Notification header field placement
- Header grouping, hidden-field filtering and section order live in `notificationFieldGroups`; screens render fields only through it.
- Any field the screen shows is sent as the screen shows it, so a saved template sample can never be submitted for a box the user left empty.
# User Management SAP APIs
- Prefer the SAP-confirmed */pr/login/login over a saved */dam/login/login for matching Login/User/Role APIs; writes select the payload action before generic legacy fallback and respect inactive action-specific configurations. Missing-only defaults preserve saved names/templates/status and use the documented PR Plant F4 address; admin-only insertion and existing success/no-retry rules remain unchanged.
- The Create User API is identified by an active POST to a */pr/login/login (SAP-confirmed; a saved */dam/login/login row is only a fallback) address (not by name); a user is added only when SAP replies STATUS=TRUE, never retried. Delete User uses the same config with a `{DELETE:{USER}}` body and removes the user only on STATUS=TRUE.
- The Display Users API is identified by an active GET to a */pr/login/login (SAP-confirmed; a saved */dam/login/login row is only a fallback) address (Create/Edit are POSTs there); rows are grouped by ZUSER and SAP passwords never go on user rows; they are held in memory only to prefill the Edit form.
- Create/Edit/Delete Role API = active PUT to */pr/login/login (SAP-confirmed; a saved */dam/login/login row is only a fallback) (User writes are POSTs; CREATE/EDIT/DELETE body key picks the action, ROLE sent as saved); role saved or removed only on STATUS SUCCESS/TRUE, never retried.
- SAP Login runs in the `sap-login` backend function (signed-out visitors cannot read SAP settings); Login API = active POST to */pr/login/login (SAP-confirmed; a saved */dam/login/login row is only a fallback) with a LOGIN template (fallback: named Login); success needs a returned USER with STATUS=ACTIVE; sap_session drives screen access (ADMIN all, else role ACTIVITIES).
- Plant F4 API = active GET to */pr/pr_attachments/approval (also accepts the configured DAM variant) (not by name); WERKS/NAME1 rows feed Create/Edit User plant pickers, falling back to the built-in plant list when absent.
- Header Plant/Role selector: plant-role pairs come from sap_session.plantRoles (else Plant F4 + demo role), stored in sessionStorage and cleared on logout. For SAP sessions the selected role scopes screen access (ADMIN all; else its SAP ACTIVITIES on selected plants, falling back to um_roles screens); it never changes SAP payloads or demo access.
- TECO Cancellation API = active PUT to */dam/workorder/order with a TECHCANCEL root key; success only on STATUS=TRUE.
- Calibration Certificate API = POST to */calibration_cer/calibration (fallback built in); reply only fills editable certificate boxes.
- Work Order F4 API = active GET to */f4_help_funct/f4 (not by name); Maintenance Activity (ILART), Revision (REVNR) and External popup Purchasing Organization (EKORG) / Purchasing Group (EKGRP) / Material Group (MATKL) / Services Service No. (SRVPOS from asnum) / Components Material (MATNR from matnr) pickers read its ilart/revnr/ekorg/ekgrp/matkl/asnum/matnr value/label lists and only set the existing boxes, never adding values to payloads.
- The Measuring Equipment Points API (Equipment → measuring points F4) is a GET to */mes_document/doc whose body template wraps equnr in a `point` object (fallback: name mentions Equipment); Document Display excludes it.

- The IW43-style Display (`/order-confirmation/display`) is read-only and reuses the Mass Fetch API unchanged, grouping reply rows by operation in `orderConfirmationDisplay.ts`.
- API Settings Send Request on */workorder/order applies the detail-lookup body rewrite only when the body asks for order/AUFNR (isWorkOrderLookupBody); other bodies (e.g. Order Type Fetch WORD_TYPE) are sent as typed, matching Postman.
- API Settings never treats a name mentioning 'Order Type' as the Order Confirmation details API (which forces POST and an ORDER body).
- Order Type → Maintenance Activity API = active GET to */workorder/order whose body template has WORD_TYPE (fallback name 'Order Type Fetch'); only a user Order Type pick calls it, limiting the ILART picker to returned MAINT_ACT values (auto-fill when one). The Work Order detail lookup excludes WORD_TYPE configs.
- SAP action result messages show SAP's own MESSAGE text alone; app wording is only a fallback when SAP sends none.
- Number boxes never step on mouse wheel: `numberWheelGuard` (installed once in main.tsx) blurs a focused number input on scroll, so no screen needs its own handling.
- Screen labels omit SAP keys via displayFieldLabel (display-only); payloads keep raw keys.
- API Settings reads of configs/systems/middleware are single-flight with a short reuse window cleared by every settings write, and default-API seeding runs once per session and skips existing name+method+system and only adds defaults for a confirmed admin session (an empty read is not proof of no APIs); the database enforces one API per name+method+system, so duplicates and repeated reads cannot recur.
- The Measuring Document List API is a GET to */mes_document/doc whose body template wraps filters in a `list` object (told apart from Display/Point Fetch/Equipment Points by template shape); every screen filter, blank included, replaces the template sample.

# Gate Pass user-scoped reads
- `sapGatePassList` isolates USERID-only GET arrays for Display and three approval screens; filter exact gpType and selected SAP environment, map explicit nested stage statuses, and coalesce concurrent reads. Existing action POST success rules and Report PUTs remain separate to preserve SAP write contracts.
- Cancel Confirmation prefers the configured CANCEL_CONFIRMATION PUT (reason plus selected operation/counter); the existing MASS_CANCEL POST is used only when it is absent, keeping legacy callers unchanged.
- Order Confirmation Display prefers the Display Order Confirmation API (active PUT on */dam/iw41/confirmation with ACTION=FETCH_DISPLAY; fallback by that name), grouping `confirmations` rows under the preceding operation row; Mass Fetch is used only when it is absent and never picks FETCH_DISPLAY.
- Actual Data (Order Confirmation Display) reads via the Confirmation Detail API: active PUT on */dam/iw41/confirmation whose template action is FETCH_CONFIRMATION_DETAIL (fallback name 'actual data'), keeping template key casing; Display sends cancel blank.
- Measuring Document Reverse API = active PUT to */mes_document/doc with a MEASDOC body; success only on TYPE=S, SAP MESSAGE shown as-is.

# Environment sync
- SAP API settings move between environments only as a configuration release (`src/config/sapConfigRelease.json`, rules in `src/lib/sapConfigReleaseCore.ts`, writes in `sapConfigReleaseSync.ts`): it carries no host, client, credential, middleware or timeout values, applies add/update only (matched by name+method on rows not tied to one SAP system, never delete or status), and is auto-applied only on a non-source environment once per newer release, because each environment has its own database and a `dist` copy never changes it.
