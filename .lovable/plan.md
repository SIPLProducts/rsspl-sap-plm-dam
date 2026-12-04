# Work Order: show Malfunction data, Damage and Notif. dates as three cards

## What changes
On Work Order Create, Change and Display (they share one screen), the "Malfnctn data / Damage / Notif. dates" tab strip is removed. The three sections appear together, side by side, as three separate cards with their existing titles.

```text
+----------------+  +----------------+  +----------------+
| Malfnctn data  |  | Damage         |  | Notif. dates   |
| Malf.Start     |  | Damage group   |  | Notif. date    |
| Time ...       |  | Damage code ...|  | Time ...       |
+----------------+  +----------------+  +----------------+
```
- Wide screens: three cards in one row; smaller screens: cards stack vertically.
- Every field, its order, read-only/editable rules, validations, live SAP values and request/response mappings stay exactly as today. Display stays read-only.

## Technical details
- `src/pages/CreateWorkOrder.tsx` `renderGroups`: replace the sub-section `Tabs` block with a plain wrapper (`work-order-subcards`) rendering `renderSapSection(section)` for each sub-section; same placement in both split and non-split header modes. Drop now-unused Tabs imports only if unused elsewhere.
- `src/styles/work-order-workspace.css`: add scoped grid for `.work-order-subcards` (3 columns at desktop, 1 column on narrow), full-width in the header grid; retarget the existing `.work-order-subtabs` rules (field label width, full-width column) to the new class and restore normal card corners.
- No changes to state, payload builders or SAP mapping. Verify build and existing Work Order tests.
