# Show SAP's own message in result popups

## Problem
After an SAP call, the popup often adds app-written text to SAP's reply. In your screenshot, SAP replied "Task is already completed." but the app added "SAP did not confirm Task Complete for the selected notification." Other screens either add text like this or replace SAP's message with fixed wording ("User created successfully.", "SAP did not confirm the action.").

## Rule (applies to every SAP read/write result popup)
- SAP sends a message (MESSAGE / MSGTXT / message / msg / TEXT, including nested rows): the popup shows only that text. Success icon when SAP reports success, error icon otherwise.
- SAP sends no message: the popup shows the HTTP status and SAP's raw reply text, so the popup is never blank. App wording is used only when nothing came back at all (network failure, timeout, missing API setup).
- Several requests in one action (e.g. two ticked tasks): one line per request, each with SAP's own text.
- Checks that run before anything is sent (required fields, "save first") keep their current text, because no API was called.

## Unchanged
Requests, payloads, response mapping, how success is decided (affirmative SAP status only, never HTTP 200 alone), retries, refresh after actions, validations.

## Screens covered
Notifications (Create, Change, Task Release/Complete, Complete, Put in Process, Postpone, Deletion flags, Priority, Downtime, Technical Object fetch), Work Orders (Create/Change/Release/TECO/Component/Service fetch), Gate Pass and Requisition Letter (create/change/approve/report), Measuring Documents, Order Confirmation, Calibration, Purchase Requisition, Inventory, Work Centre, User Management (users and roles), Login, API Settings Send Request.

## Technical details
- New `src/lib/sapResultMessage.ts`: `sapReplyMessage(parsedBody)` (shared alias + nested-row extraction, joins distinct messages) and `sapResultText(reply, httpStatus, rawBody)` fallback.
- Each `src/lib/sap*.ts` result builder returns `message = sapReplyMessage(...) || fallback` with no prefixed/suffixed app sentences; success flags untouched.
- Pages that compose their own Swal text (CreateNotification, CreateWorkOrder, PlanningPages, GatePassScreen, InventoryPages, CreateWorkCentre, Login, userManagementService) show the returned message directly via the existing `showNotificationActionAlert`/Swal helpers.
- Update tests that assert the old composed wording to assert SAP's message is shown as returned; add tests: SAP message only, empty SAP message → HTTP/raw fallback.
- Record the rule in `src/lib/AGENTS.md`.
