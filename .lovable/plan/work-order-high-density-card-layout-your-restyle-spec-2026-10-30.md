# Work Order: high-density card layout (your restyle spec)

Applies to Create, Edit and Display. Fields, saved values, F4 lookups, buttons and everything sent to SAP stay exactly as they are. Presentation only.

## What you will see

1. **Light grey page background** behind the Work Order screen (Fiori-style neutral).
2. **Top action bar**: white strip with the title, order number/description, status badges (Order Type, Priority, System/User Status when SAP sends them) on the left, and Save / Release / Completion / Close / Cancel buttons on the right, thin bottom border.
3. **Tabs**: small text; active tab blue with a 2px blue underline; inactive tabs grey, darker on hover. Tabs wrap instead of scrolling sideways.
4. **Cards in a grid**: 1 column on phones, 2 on tablets, 4 on wide screens. Each group (Person responsible, Dates, Reference object, etc.) is a white card with a thin border, small rounding and soft shadow.
5. **Card headings**: small bold UPPERCASE titles with a thin divider line under them.
6. **Labels above boxes** (instead of beside), 11px semi-bold grey.
7. **Compact boxes**: 32px tall, 12px text, very light grey fill that turns white with a thin blue outline when you click in.
8. **Lookup fields** (Planner Group, Plant, Equipment, Functional Location, etc. — those that already have F4 search): the search icon sits inside the right end of the box.
9. Operations and Components tables keep the same columns, with the same compact text size.

No inner scroll boxes are added.

## Technical details
- Implement in `src/styles/work-order-workspace.css` scoped to `.work-order-screen`, replacing the earlier "label-left" and Fiori blocks so rules don't fight.
- Colours via semantic tokens (background/card/border/muted/primary) scoped to the screen — mapped to the spec's slate/blue shades — instead of hardcoded `bg-white`/`slate-*` classes, so theming keeps working.
- Grid: `.work-order-tab-content` → 1 / 2 (md) / 4 (lg) columns, gap .75rem; full-width for tables, sub-tabs and long text.
- `CreateWorkOrder.tsx`: only class/markup tweaks — status facts rendered as small badges, F4 search buttons positioned inside the input wrapper (same handlers).
- Verify with Playwright at 1280px and 889px on Create and Edit; run the Work Order tests.
