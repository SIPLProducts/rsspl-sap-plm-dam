# SAP-style Work Order screen redesign

## Scope
Redesign **Create Work Order and Change Work Order** using the uploaded SAP screenshots as the visual reference. Match the SAP tab order, compact header, grouped field arrangement, tables, and pale blue/gray appearance. Leave the Work Orders list, Notification screens, and global navigation unchanged.

## Confirmed starting point
- Create and Change share one screen with configuration-driven header fields and two existing table tabs: Operations and Components.
- Header fields currently sit above those tabs in separate groups.
- The supplied SAP reference shows ten main tabs and grouped HeaderData, organization, location, planning, and control views.
- You chose to show every SAP tab, with unsupported tabs disabled rather than populated with sample data.

## Presentation changes
1. **SAP-style central header**
   - Place Order type, Order number, and description together, followed by system status, using existing values and controls.
   - Preserve existing status editing, disabled fields, Save/Cancel behavior, and loading states. Do not introduce actions from the SAP toolbar.
   - Keep Create as the existing single-screen workflow; do not add a separate initial-screen step.

2. **Full SAP tab structure**
   - Display tabs in this order: **HeaderData, Operations, Components, Costs, Partner, Objects, Additional Data, Location, Planning, Control**.
   - Open HeaderData initially to match SAP. Keep Operations and Components fully functional.
   - Enable other tabs only where existing configured fields or already-loaded data can populate them without new integrations. Otherwise show them disabled, with an accessible explanation.
   - Do not create new tables, fields, sample rows, cost totals, or task-list actions merely because they appear in the reference.

3. **Field arrangement**
   - Arrange HeaderData into SAP-style groups: **Person responsible, Dates, Reference object**, followed by other supported header groups.
   - Place supported organization fields under Additional Data, location/account-assignment fields under Location, maintenance-planning fields under Planning, and administrative/control fields under Control.
   - Use compact label/control rows, aligned code/description pairs where those descriptions already exist, and SAP-equivalent visible captions without changing field meaning or bindings.
   - Preserve every configured field. Keep unmatched fields in an additional HeaderData group rather than hiding them. Show each editable control once; retain all values when switching tabs.
   - Show malfunction/first-operation groups only when supported by existing fields; do not add duplicate editable operation controls.

4. **Appearance and tables**
   - Replace the current Notification-like underline tabs with compact SAP-style tabs, restrained borders, blue-gray section title bands, pale surfaces, and dense but readable controls.
   - Match Operations and Components table hierarchy and spacing while retaining all configured columns, original row order, and existing Add/remove controls.
   - Do not copy blank filler rows, yellow sample selections, desktop-window chrome, or screenshot values.
   - Keep fields usable on narrow screens and contain horizontal scrolling inside the tab strip and wide tables.

## Functionality safeguards
- No changes to API settings, endpoints, transports, CSRF, payload builders, templates, response handling, validation, defaults, or business logic.
- Preserve current field types, editable/disabled states, required indicators, state bindings, detail loading, Save/Cancel, and row metadata.
- Use screenshots only for presentation, never as business data.
- No live SAP writes during verification.

## Technical approach
- Keep changes within Work Order presentation code and its locally scoped stylesheet; add a small presentation-only field/tab classifier if needed.
- Reuse existing field renderers, shadcn controls, and Add/remove handlers. Do not modify Work Order SAP modules or shared Notification components.
- Define SAP-style colors through semantic HSL tokens scoped to the Work Order workspace, without changing the global theme.
- Update presentation tests for the full tab structure and HeaderData default; record the presentation boundary in the architecture rules during implementation.

## Verification
- Verify exact tab names/order, unsupported-tab disabling, field placement, single control instances, and configured fields remaining visible.
- Check Create and Change at narrow, medium, and wide widths for clipped labels, overlap, and page-level overflow.
- Exercise field editing, tab retention, Operations/Components Add/remove, and existing disabled states.
- With controlled SAP responses, exercise detail loading, Create/Save, and UI readback; compare outgoing requests against existing contracts and confirm one write per submission.
- Run Work Order regression tests and relevant Notification tests; check preview build and browser errors. Live SAP saving remains outside this visual-only verification.