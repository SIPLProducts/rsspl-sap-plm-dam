# Remove "Order" from the Notification Header

The Notification Header is one shared section used by Create, Change and Display Notification, so a single change covers all three screens.

## What changes
- Remove the read-only "Order" box from the header. Notification, Type, Notific. Status, Company Code and Maintenance Plant stay as they are.
- Tighten the header grid by one column so the remaining boxes fill the row with no gap.

## What does not change
- The order value is still read from SAP and kept in the screen's data; requests sent to SAP, validations, and the "Order Number" box with its eye button in the Technical Object card stay the same.

## Technical details
- `src/components/shared/NotificationHeader.tsx`: delete the Order cell; grid `repeat(5,...)` becomes `repeat(4,...)`; keep the `order` prop as optional/unused so callers are untouched.
- `src/test/NotificationHeader.test.tsx`: replace the Order label assertion with one asserting no "Order" box is shown.
