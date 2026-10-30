# Tidy the Control tab cards

The Control tab cards are tall and mostly empty because each label sits above its box. Rearrange them to match the Header Data look.

## Changes

- **One row, 12 columns:** Administrative data (3) | Planning indicator (2) | Parameters (5) | Reservations/purchase requisitions (2). Reservations moves up into the row instead of sitting alone below it.
- **Labels beside inputs:** Every label sits to the left, and its box fills the rest of the card width. This applies to Entered By, Costing Sheet, Res./Purc. req. and the rest. Parameters keeps its 2 columns.
- **Same height:** All cards stretch to the height of the tallest card, so there are no ragged bottoms.
- **Planning indicator:** The three radio options sit closer together.
- **Smaller screens:** Cards go 2 per row on narrow screens and 1 per row on phones.

## Not changing

- No fields are added, removed or renamed.
- Values, options and anything sent to SAP stay the same.

## Technical details

- Styling changes only, in `src/styles/work-order-workspace.css`. The rules are scoped to sections with `aria-label` Administrative data, Planning indicator, Parameters and Reservations/purchase requisitions.
- These cards use the `sap-rows` field markup, so the rules override that row grid to use `7rem minmax(0,1fr)`, and the inputs get `width: 100%`.
- I'll check the result with a screenshot at 1280px and at your screen width.
