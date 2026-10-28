## Split Items into "Object Parts" and "Damage Parts" sub-tabs

In SAP each item row carries both an object part and a damage code, so both sub-tabs show the **same item rows**, each with its own columns. Nothing is removed from what gets sent to SAP.

### What the user sees (Items tab in Create, Edit, Display Notification)
A small switch, styled like the existing Items/Causes switch, with two tabs:

- **Object Parts**: Item number, Object Part Grp (OTGRP), Object Part Code (OTEIL), Item Text (FETXT), Remove.
- **Damage Parts**: Item number, Damage Grp (FEGRP), Damage Code (FECOD), Damage Code Text, Remove.

- "Add Item" stays in the shared header and adds one row, which shows up in both tabs.
- Item numbering, sort order, dropdowns, F4 lookups, Retry errors and remove work exactly as they do now.
- Object Part errors show on the Object Parts tab. Damage errors show on the Damage Parts tab.

### Technical details
- Only change the `items` block passed to `NotificationWorkspace` in `src/pages/CreateNotification.tsx`. Use a local `itemsSubTab` state (default `object`) and the shadcn `Tabs`, with the same classes as the existing Items/Causes switch.
- The `items` state, `updateItem`, `renderItemSelector`, the payload builders and the APIs stay as they are. Display mode keeps its current read-only behaviour.
- No other screens are touched.
