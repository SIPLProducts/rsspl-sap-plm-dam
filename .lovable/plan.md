I’ll update the Work Orders flow so clicking a work order number opens the change screen with that saved work order’s data loaded for editing.

Implementation plan:

1. Add a change route for work orders
   - Add `/work-orders/:orderNumber` in the app router.
   - Reuse the existing `CreateWorkOrder` page in edit/change mode, similar to Equipment and Notifications.

2. Make work order numbers navigable
   - In `WorkOrders.tsx`, make the order number cell clickable.
   - Navigate to `/work-orders/{OrderNumber}` and pass the selected row data through route state for fast prefill.
   - Keep table filtering and other columns unchanged.

3. Convert `CreateWorkOrder` into create/change mode
   - Read `orderNumber` from the URL.
   - If present, show title as `Change Work Order`.
   - Prefill all saved fields from `mockWorkOrders` or route state:
     - Order Number
     - Notification
     - Order Type
     - Planning Plant
     - Priority
     - Planner Group
     - Work Center
     - Functional Location
     - Equipment
     - Description
     - Operations
     - Components
   - Disable editing of Order Number in change mode.

4. Make form fields editable and state-backed
   - The current page has several uncontrolled inputs. I’ll convert them to controlled state so changes are actually saved in the screen state.
   - Operations and components rows will also update their state when edited.

5. Save behavior
   - In create mode: keep current create behavior and return to Work Orders.
   - In change mode: show success message like `Work Order 4000001 updated successfully` and navigate back to Work Orders.
   - Since the current work order list is mock/local data, this will update the change screen behavior without adding a backend database.

Technical details:
- Files to update:
  - `src/App.tsx`
  - `src/pages/WorkOrders.tsx`
  - `src/pages/CreateWorkOrder.tsx`
- No database changes are required.
- No API settings changes are required unless you later want Work Order changes to call a live SAP Change Work Order API.