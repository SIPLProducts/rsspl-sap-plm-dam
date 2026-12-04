# Eye button beside Order Type (Notification Change/Display)

## What changes
- An eye button appears to the right of the Order Type box in the Technical Object card, sized like the Equipment picker button.
- Clicking it opens the existing Work Order Display screen for that order number (e.g. 260000000005), which loads the order from SAP as it does today.
- The button is disabled when Order Type is blank.
- Works in both Change and Display; in Change mode, unsaved edits stay protected by the app's existing leave behavior (no new prompts added).

Nothing else changes: the box stays read-only and is not sent to SAP; all other fields and navigation stay as they are.

## Technical details
- `src/pages/CreateNotification.tsx`: wrap the Order Type input in a flex row and add an outline icon `Button` (lucide `Eye`, aria-label "Display work order") that calls `navigate(`/work-orders/${encodeURIComponent(orderTypeValue)}/display`)` — the same route the Work Order list uses.
