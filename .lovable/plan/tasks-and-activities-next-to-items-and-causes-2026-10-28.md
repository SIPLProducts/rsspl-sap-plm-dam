# Tasks and Activities next to Items and Causes

## What changes
On Create, Edit and Display Notification:
- The small tab bar that now shows **Items | Causes** will show **Items | Causes | Tasks | Activities** side by side, all with the same look.
- **Tasks** and **Activities** come off the top tab bar. The top bar then shows General Information, Malfunction Data and Items.
- The Tasks and Activities content stays exactly the same: tables, checkboxes, Release/Complete Task buttons, F4 lookups, Save and every SAP request.
- The Object Parts / Damage Parts sub-tabs under Items stay as they are.

## Technical details
- `src/components/shared/NotificationWorkspace.tsx`: remove `Tasks` and `Activities` from the top-level `tabs` list (and their icons). Inside the `Items` TabsContent, make the inner Tabs controlled and add `tasks` and `activities` triggers/contents that render the existing `tasks` / `activities` props.
- Existing code that jumps to a tab (for example, validation sending the user to `'Activities'` or `'Tasks'` in `CreateNotification.tsx`) gets mapped: the top tab becomes `Items` and the inner tab is set to the matching section, so error navigation still works.
- No changes to state, payloads, transports or business logic. Run the existing notification tests afterward.
