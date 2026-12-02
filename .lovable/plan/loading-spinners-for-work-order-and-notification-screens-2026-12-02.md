# Loading spinners for Work Order and Notification screens

## What you will see
- A spinner whenever a SAP request is running on any Work Order or Notification screen (Actions list, Create, Change, Display, number-entry lookups).
- List screens: a spinner overlay on the table while records load or refresh, with "Loading…" text.
- Create/Change/Display: a spinner over the form while order/notification details are being fetched, and a spinner inside the Save / Create button while it is being sent (button disabled to prevent double clicks, as today).
- Action buttons (Release, Complete, Cancel TECO, Put in Process, Postpone, Deletion Flag, Convert to Work Order, etc.): spinner in the button while the request runs.
- Lookup boxes (Equipment, Functional Location, Control Key, Damage/Cause/Activity pickers): small spinner next to the field while options load.
- Every spinner disappears as soon as SAP replies, whether success or error.

## What stays the same
- All layouts, fields, tabs, payloads, validations, confirmations and result messages are unchanged. Spinners only show/hide; no request timing or content changes.

## Technical details
- Add `src/components/shared/LoadingOverlay.tsx` (absolute overlay with `Loader2` animate-spin, semantic tokens `bg-background/60`, `text-primary`, `aria-busy`, `role="status"`) and reuse existing `Loader2` for buttons.
- Reuse loading flags that already exist (WorkOrders.tsx, Notifications.tsx, CreateWorkOrder.tsx, CreateNotification.tsx, NotificationActionToolbar.tsx); add a `loading` boolean only where a request currently has none (detail hydration in Change/Display, WorkOrderNumberEntry/NotificationNumberEntry lookups, any action/save without a flag), set in `try/finally` so it always clears.
- No changes to SAP helper modules or API contracts.
- Verify in browser that spinners render and clear on list load and on opening a record.
