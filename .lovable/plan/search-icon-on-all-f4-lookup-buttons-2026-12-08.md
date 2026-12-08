# Search icon on all F4 lookup buttons

Replace the up/down arrow icon on every F4 lookup button with a magnifying-glass (Search) icon. Icon only — no change to what the buttons do, the lookup lists, SAP calls or validations.

## Where
- Shared F4 picker button (Work Order create/change: Planner Group, Main Work Center, Maintenance Activity, Work Center in Operations, Material in Components, Revision, etc.)
- Shared Plant F4 field and Option F4 field (used across Equipment, Functional Location, Work Centre, Measuring Documents, Gate Pass and others)
- Notification create/change F4 buttons (four lookup buttons in the header/items)

## Not changed
- Plain dropdowns (Select menus, sidebar, user-management pickers) — these are not F4 lookups.
- Button size, position, colours, tooltips and click behaviour.

## Technical details
- `SapF4PickerButton.tsx`: render `Search` for all fields (including the `revnr` ChevronDown case).
- `PlantF4Input.tsx`, `OptionF4Input.tsx`: swap `ChevronsUpDown` for `Search`, same classes.
- `CreateNotification.tsx`: swap the four `ChevronsUpDown` usages for `Search`.
- Update any tests that query the old icon (none expected).
