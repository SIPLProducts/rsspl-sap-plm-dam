# Object Parts and Damage Parts as main sub-tabs

## What changes
On Create, Edit and Display Notification, the small tab bar will read:

```text
Object Parts | Damage Parts | Causes | Tasks | Activities
```

- The "Items" sub-tab is removed. Object Parts opens first by default.
- The second, nested row of Object Parts / Damage Parts buttons inside Items is removed.
- **Object Parts** shows the same table as today: item number, object part group, object part code, item text, delete, and Add Item.
- **Damage Parts** shows the same table as today: item number, damage group, damage code, damage code text, delete, and Add Item.
- The top tab bar (General Information, Malfunction Data, Items) stays unchanged.

## What stays the same
Item rows, F4 lookups, numbering, Add/Delete, everything sent to SAP, Causes/Tasks/Activities, and validation jumps (an Items error opens Object Parts).

## Technical details
- `NotificationWorkspace.tsx`: inner tab default `object`; replace the `items` trigger/content with `object` and `damage` triggers, rendering two new props (`objectParts`, `damageParts`); keep `items` as fallback.
- `CreateNotification.tsx`: split the current items card into two renders by fixed sub-tab, drop the internal toggle; any code that switches to the `items` inner tab switches to `object`.
- Update the existing tab-layout test.
