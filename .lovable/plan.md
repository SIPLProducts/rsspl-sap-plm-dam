# Notification Display: View button + modal for array columns

## Current state (verified)
- `src/pages/Notifications.tsx` (~line 477-486): for each dynamically derived column, the cell renders `formatNotificationDisplayValue(value)`. When the value is an object/array (`complex === true`), it renders the full multi-line summary text directly in the cell (`whitespace-pre-line`, min 220px wide).
- `src/lib/sapNotifications.ts`: `formatNotificationArrayValue` builds "Label: value" pairs per array row using `notificationFieldLabel` (fully dynamic, no hardcoded field lists).
- The array collections (Items, Cause, Task, Activity) come from response paths like `notification.items[]`, discovered dynamically from the live SAP response — they must not be hardcoded.

## Change
1. **`src/pages/Notifications.tsx`** — replace inline array rendering with a View button + dialog:
   - In the cell renderer: when `value` is an array (and non-empty), render a small `View` button (ghost/outline, `Eye` or similar icon + label) instead of the text summary. Empty arrays keep rendering `—`.
   - Non-array complex objects (if any appear dynamically) keep a View button too — anything not a plain scalar gets the modal treatment; scalars render as today.
   - Add local state `arrayViewer: { title: string; value: unknown[] } | null`.
   - Add a `NotificationArrayDialog` using the existing shadcn `Dialog` component:
     - Title = the column's field label (`field.uiFieldName || notificationFieldLabel(path)`).
     - Body renders the complete array data dynamically:
       - Array of objects → each entry shown as a numbered section (Item 1, Item 2, …) with every key rendered as `Label: value` via `notificationFieldLabel` (reuse `formatNotificationArrayValue` output per row), each entry in its own bordered block.
       - Array of scalars → simple bulleted list.
       - Uses `ScrollArea`/max-height so large arrays scroll inside the modal.
     - No hardcoded field names — everything derives from the response row's own keys.
   - Clicking View stops row-click propagation (row navigates to edit).
2. **No changes** to `sapNotifications.ts` formatting logic (it is reused for the modal content), Create/Change flows, filters, charts, pagination, or any other screen.

## Verification
- Focused test: extend `src/test/sapNotifications.test.ts` only if a helper is extracted; otherwise verify via typecheck + Playwright stubbed run (same stubbing approach as the Notification Display turn): confirm the Items/Cause/Task/Activity cells show a View button, clicking opens the modal with "Damage Code Text: Filter Choked" etc., and other columns are untouched.
- Run `tsgo --noEmit` and the test suite; check build log clean.
