# Work Orders split into four screens

## Sidebar
**Work Orders** becomes an expandable parent (like Notifications) with:
- Work Order Actions
- Work Order Create
- Work Order Change
- Work Order Display

The active child is highlighted; collapsed sidebar keeps the wrench icon.

## Work Order Actions
- Keep: Load from SAP (order number + Get from SAP), filters, list table, row selection, Refresh, and the action bar: Release, Technical Completion, Business Completion, Cancel Business Completion — same confirmations and SAP results.
- Remove: Create / Edit / Display buttons in the header; clicking a row or order number only selects it (no jump to Change).

## Work Order Create
- Keep: all create fields, operations/components, Save, Cancel.
- Remove: Create/Edit/Display tab buttons.

## Work Order Change
- Keep: number entry, editable fields, Save, Cancel, TECO warning, readback check.
- Remove: Release / TECO / BC / Cancel BC buttons from the header (they live only on Work Order Actions) and the tab buttons. Title reads "Change Work Order".

## Work Order Display
- Keep: number entry, read-only form, Close.
- Remove: tab buttons.

## Styling
Number-entry screens get the same centered card with title and short hint used on Notifications; headers use consistent spacing.

## Unchanged
All SAP calls, payloads, validations, Save/readback logic, action confirmations, role rules and existing links (`/work-orders`, `/work-orders/:number`, `/work-orders/:number/display`).

## Technical details
- `AppSidebar.tsx`: give Work Orders `children` with path matchers (same mechanism as Notifications).
- `WorkOrders.tsx`: drop `WorkOrderModeTabs`; row/link onClick selects instead of navigating.
- `CreateWorkOrder.tsx`: drop `WorkOrderModeTabs` and the four action buttons JSX in edit mode (handlers stay); rename edit title.
- `WorkOrderNumberEntry.tsx`: drop tabs, restyle card.
