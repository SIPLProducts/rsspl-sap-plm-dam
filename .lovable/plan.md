# Work Order Create / Change / Display redesign (Notification look)

Visual-only redesign of the Work Order Create, Change and Display screens so they match the Notification screens. Every field, SAP name, dropdown, value help, validation and SAP request stays exactly as it is today.

## What you will see
- **Header card** like Notification: title (Create / Change / Display Work Order), order number ("New" in Create), order type, description, system/user status badges where SAP returns them, company code and maintenance plant. Save and Cancel sit top-right (Display shows Change and Close instead).
- **Tabs** in the Notification tab style, with icons: General Information, Operations, Components, Costs, Partners, Objects, Additional Data, Location, Planning, Control. A tab only appears if the screen already has fields for it, so nothing new or fake is added.
- **General Information** split into cards: Technical Object, Order Details, Planning & Responsibilities, Dates. Labels and boxes line up the same way as Notification.
- **Operations / Components / Costs** tables use the Notification table style: same headers, row add/remove icons, scroll on small screens. Add/Edit/Delete only where they work today. The Operation No. requirement on Components stays.
- **Display**: same layout, every box read-only, no add/remove buttons.
- **Change**: same as today's editing rules.
- Works on desktop, tablet and mobile (cards stack, tabs scroll sideways).

## Unchanged
SAP requests for Create and Change, readback check after Change, Notification pre-fill, role access, required-field checks, field names, the Work Order list and Actions screen.

## Technical details
- Reuse `src/styles/notification-workspace.css` classes; add a scoped `work-order-workspace` wrapper with token-based styles only.
- Edit only presentation in `CreateWorkOrder.tsx` and `workOrderEditLayout.ts` (section-to-tab/card grouping by SAP key, unknown keys go to Additional Data so none are dropped).
- No changes to `sapWorkOrderCreate.ts`, change payload builders, or any API code.
- Verify with typecheck, existing Work Order tests, and Playwright screenshots of Create, Change and Display at desktop and mobile sizes.
