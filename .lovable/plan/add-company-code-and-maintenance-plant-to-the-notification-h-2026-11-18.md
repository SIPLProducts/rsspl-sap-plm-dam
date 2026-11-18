# Add Company Code and Maintenance Plant to the Notification header

## What you'll see
The header row (Notification, Type, Notific. Status, Order) gets two more read-only boxes in the same style: **Company Code** and **Maintenance Plant**. They sit to the right of Order on one aligned row on wide screens, and wrap neatly on small screens. This applies to Create, Edit and Display.

- **Maintenance Plant:** shows the plant chosen on the form (SWERK), so it updates as you pick one, even on Create.
- **Company Code:** shows SAP's `BUKRS` from the loaded notification in Edit and Display. On Create it stays blank until SAP returns one, because nothing on the form sets it.

## Not changed
These are display-only boxes. Create and Save payloads, the field lock on completed notifications, status actions and every other field work as before.

## Technical details
- `notificationHeaderValues` in `src/lib/notificationHeader.ts` also returns `companyCode`, read case-insensitively from `BUKRS` or `COMPANYCODE`.
- `NotificationHeader.tsx` gets `companyCode` and `maintPlant` props and two more cells. The grid becomes `md:grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,1fr))]`.
- `CreateNotification.tsx` passes `maintPlant={maintPlant}`.
- A test checks that `companyCode` is read from a live row.
