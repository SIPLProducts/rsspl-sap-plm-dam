# Work Order: match reference look (style only)

Only appearance changes. No fields, buttons, data loading, Save or SAP requests change. Applies to Create, Edit and Display.

## What changes
1. **Header**: white bar, with "Maintenance Order" small above a large order number and description. Order Type, Priority, Main Work Center and the other facts show as plain label/value columns, not pill badges. Buttons get smaller (24px tall, 11px text), with Save as the main blue button.
2. **Tabs**: one thin row of 12px tabs. The open tab is blue with an underline. Less space between tabs.
3. **Cards**: 4 columns on desktop, 2 on tablet, 1 on phone. Padding drops from 16px to 8px and gaps from 12px to 8px. Card titles use normal case, bold 12px text, like "Order Details".
4. **Fields**: the label sits on the left (about 110px wide) and the box on the right, on one row, like the reference. Two fields per row inside wide cards, where they fit. Boxes become 24px tall with 12px text, and spacing between rows drops to 4px. F4 and calendar icons stay in place.
5. **Operations / Components tables**: full width, 22px rows, 11px text, a light grey header row, and compact table buttons.
6. **Page background**: light grey with white cards and smaller outer margins, so General Data fits on one laptop screen without inner scroll boxes.

Panels the reference shows but SAP doesn't send data for (costs, timeline, attachments) are not added.

## Technical details
- Add one final override block to `src/styles/work-order-workspace.css`, scoped to `.work-order-screen`. It replaces the "High-density card layout" rules for padding, heights, label layout and badges. It uses design tokens only.
- No TSX logic changes. If needed, only class names on the header facts wrapper.
- Check Create, Edit and Display with Playwright at 1280px and 889px. Run the Work Order tests.
