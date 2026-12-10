# Add a + button next to Control Key on Work Order Create

## What you will see
- On the Create (and Change) Work Order screen, each Operations row gets a small **+** button right after the Control Key dropdown, like the one already on Display.
- Clicking **+** opens the same Services / External Processing popup that pressing Enter on Control Key opens today, for that row.
- Pressing Enter on Control Key keeps working as before.

## What stays the same
- The popup itself, its fields, Confirm/Cancel, and how its values are saved.
- All requests sent to SAP and field mappings.

## Technical details
- In `src/pages/CreateWorkOrder.tsx`, the non-display STEUS branch wraps the existing `<select>` in a flex container and adds a `Plus` button (`aria-label="Open services for operation N"`) calling `setExternalOpIndex(idx)`; select width reduced to fit. No other logic changes.
