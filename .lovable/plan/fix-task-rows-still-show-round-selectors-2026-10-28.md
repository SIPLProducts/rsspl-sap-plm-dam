# Fix: Task rows still show round selectors

## Finding
- The screenshot is from the live site (rsspldam.siplproducts.com). The checkbox and multi-select change was made in the preview but hasn't been published, so the live site still runs the older single-select version.
- In the current code, the task rows use the square checkbox component with multi-select. No radio-style control is left in that table.

## Steps
1. Add a small style rule, used only on the Notification screen, that keeps the task-row checkboxes square with a visible tick. This way, no other styling can make them look round.
2. Add the "select all" checkbox to the Select column header. It ticks or clears only the rows that can be selected.
3. Add a test confirming two tasks can be ticked together and each one sends its own unchanged single-task request.
4. Open Edit Notification in the preview, go to the Tasks tab, and confirm with a screenshot that the boxes are square, several can be ticked, and "Selected Task" lists them.
5. Ask you to publish, so the live site gets the update.

## Unchanged
- Task API cards, request bodies, confirmations, refresh logic, and the other tabs.
