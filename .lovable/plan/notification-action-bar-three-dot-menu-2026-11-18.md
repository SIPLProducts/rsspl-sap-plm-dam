# Notification action bar: three-dot menu

## What changes
On the Create/Edit/Display Notification screens, the action bar at the top shows:
- **Release** and **Complete** as buttons, as they look today.
- A **three-dot (⋮) button** to their right. Tapping it opens a small menu with **Postpone**, **Set Deletion Flag** (in red) and **Reset Deletion Flag**, each with its current icon.

Picking an item from the menu opens the same confirmation popup as today: same API choice, same SAP call, same result message.

## What stays the same
- All five actions, their APIs, payloads, confirmations, duplicate-click protection and SAP result messages.
- When actions are unavailable (nothing selected, busy, completed lock), the menu items are disabled with the same reason shown.
- The Notifications list page's action panel keeps its current full row of buttons.

## Technical details
- `src/components/shared/NotificationActionToolbar.tsx`: only in `compact` mode, split `actions` into primary (`PUT_IN_PROCESS`, `COMPLETE`) rendered as buttons, and the rest rendered as `DropdownMenuItem`s inside a shadcn `DropdownMenu` with a `MoreHorizontal` ghost icon trigger (`aria-label="More notification actions"`). Menu items reuse the existing click handler (extracted into one `openAction(key, el)` function); focus returns to the ⋮ trigger after the dialog.
- The trigger is hidden when no secondary actions are allowed by `actionKeys`.
- Existing toolbar tests (non-compact) unchanged; add one test that compact mode shows Release/Complete as buttons and Postpone/Set/Reset Deletion Flag inside the ⋮ menu opening the same confirmation.
