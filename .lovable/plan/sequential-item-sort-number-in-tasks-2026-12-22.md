# Sequential Item Sort Number in Tasks

## Requested change
Show the Task tab’s **Item Sort Number** as a read-only sequence: **1, 2, 3, 4, …**, based on the displayed task row order.

## Confirmed current behavior
The shared Notification Create/Change/Display screen currently renders Task **Item Sort Number** from the underlying row value, which can be blank. **Task Sort Number** is a separate field currently displayed as read-only **1**.

## Implementation
1. Change only the Task Item Sort Number presentation to show the displayed row position plus one.
2. Keep the existing compact width and alignment. Renumber visible items automatically after adding or removing task rows.
3. Apply this consistently in Notification Create, Change, and Display through the shared renderer.
4. Leave Task Sort Number unchanged. Preserve underlying SAP item/task identifiers, request mappings, validations, selections, and Release/Complete actions. Do not write generated display numbers into task data or SAP requests.

## Verification
- Check multiple task rows display 1, 2, 3, 4, including rows whose underlying item numbers are blank or nonsequential.
- Check adding/removing rows keeps the visible sequence consecutive.
- Confirm underlying identifiers and SAP request values are unchanged, and Task Sort Number still displays 1.
- Run relevant existing Notification checks, check the running Task tab, and confirm a clean build.

## Technical scope
Presentation-only adjustment in `src/pages/CreateNotification.tsx`, plus focused checks where appropriate. No database, API configuration, deployment, or other tab changes.
