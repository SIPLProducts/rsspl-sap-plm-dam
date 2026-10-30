# Apply the Header Data look to the other Work Order tabs

Apply the same compact look to the other tabs on the Work Order screen (Create, Edit and Display). Header Data uses these rules:

- Cards sit side by side in one row across the full width, using a 12-column split.
- Inside each card, labels sit on the left with a fixed width and inputs fill the rest.
- Spacing, input height and fonts stay compact.
- The page scrolls normally. Tabs don't get their own scroll bars.

## Per-tab layout (12 columns)

- **Additional:** Organization (col 6) | Component Maintenance Cockpit Control (col 6)
- **Location:** Location data (col 6) | Account assignment (col 6)
- **Planning:** Generating Maintenance Plan (col 6) | Task Lists (col 6)
- **Control:** Administrative data (col 3) | Planning indicator (col 3) | Parameters (col 6, fields in 2 columns inside)
- **Costs / Partner / Object list:** each card is full width (col 12), with fields in 2 columns inside.
- **Operations / Components:** the tables stay full width, using the same compact table style they have now.

On narrower screens the cards stack (2 per row, then 1 on phones), the same way Header Data does.

## Not changing

- No fields are added, removed or renamed.
- Values, F4 lookups, Save, actions and anything sent to SAP stay exactly as they are.

## Technical details

- Styling changes only, in `src/styles/work-order-workspace.css`, scoped to each tab panel. Each panel is targeted by its section `aria-label` or its tab value, following the `6fr 3fr 3fr` pattern already used on the Header Data tab.
- The 7rem label column and the `.work-order-field` grid are reused, and the existing mobile breakpoints at 1023px and 640px are kept.
- I'll check Create, Edit and Display with screenshots of each tab.
