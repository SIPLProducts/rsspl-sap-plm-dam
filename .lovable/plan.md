# Reported By: typeable box + F4 search button (like Equipment)

## What changes
On Create and Edit Notification, Reported By becomes a text box you can type into, with a search button on its right (same look as Equipment).
- Typing: the typed user number is kept as-is.
- Search button: opens the popup list from the existing Reported By F4 API ("F4s for Functional location" card, already used today). Search by user number, name or department. Picking a row fills the box and closes the popup.
- Below the box, the selected person's name (and department) shows in small grey text, like Equipment's description.
- While loading: button disabled and "Loading reporters…". On error: message plus a Retry button.
- Display mode: read-only box, no search button.

## Unchanged
Only the user number (QMNAM) is sent to SAP; Create/Change payloads, Equipment and all other fields stay as they are.

## Technical details
- `src/pages/CreateNotification.tsx`, `reportedBy` block only: replace the combobox/Input branch with `Input` (always, `readOnly`/disabled in display) + `Popover` icon button (`ChevronsUpDown`, `aria-label="Select reporter"`), reusing `reporterOptions`, `reporterOpen`, existing `label()` formatting.
- Wrap the current reporter load effect into a `loadReporterOptions` callback so Retry can call it; no change to `fetchFunctionalLocationF4Options('reportedBy')`.
- Add a small test confirming picking an option sets only the user number.
