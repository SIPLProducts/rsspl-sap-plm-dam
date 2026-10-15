# Release Button on Work Order Display and Edit Screens

## Confirmed scope
- The button is **presentation-only for now**: it is not connected to any SAP API and performs no request. You will provide the Work Order Release API later; only then will it be wired up.
- On the **Work Orders list (Display)**, Release appears in a **selected-order toolbar**, mirroring the Notifications list pattern.
- On the **Edit screen (Change Work Order)**, Release sits in the header beside Save and Cancel, matching the SAP toolbar placement from your screenshot.
- No existing functionality, API integrations, payloads, or business logic change. The list stays read-only and rows still open Edit on click.

## Changes

### 1. Work Orders list (Display) — selected-order toolbar
- Add a selectable mechanism consistent with the Notifications list (row checkboxes) so a user can pick one order.
- Add a compact toolbar area above the table showing **SELECTED WORK ORDER** with the selected order number (or "None selected") and a **Release** button.
- Release is disabled with an explanatory tooltip ("SAP action is not connected"), matching how unconnected notification actions appear. No confirmation dialog, no SAP call, no synthetic results.
- Keep filters, summary cards, charts, table columns and row navigation exactly as they are.

### 2. Edit screen (Change Work Order) — header Release button
- Add a **Release** button in the page header next to Save and Cancel, styled like the existing header buttons (clean, professional, consistent with the SAP toolbar reference).
- Disabled with the same "SAP action is not connected" tooltip. No request is sent and no state changes.

### 3. Tests and housekeeping
- Add/extend a presentation test covering: Release button present on Edit header (disabled), toolbar visible on the list with a selected order number, no network calls triggered by Release.
- Update `roadmap.md` with the task and mark it complete.

## Technical details
- Changes stay in `src/pages/WorkOrders.tsx`, `src/pages/CreateWorkOrder.tsx` (header area only) and a test file; no SAP lib, config, or payload code is touched.
- Per project rules, unconnected actions remain presentation-only — the button must not fabricate results or imply success.
- Reuse existing design tokens and button variants; no new global styles needed.

## Verification
- Run the full vitest suite; check the build log for errors.
- Browser-check both screens at desktop and narrow widths: toolbar appears with a selected order, Release is disabled with its tooltip, row click still opens Edit, and no requests are fired when Release is clicked.
