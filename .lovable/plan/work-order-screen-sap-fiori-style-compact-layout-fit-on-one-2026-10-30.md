# Work Order screen: SAP Fiori-style compact layout (fit on one page)

Goal: Create / Edit / Display Work Order screens look like the reference screenshot and fit in one desktop screen without page scrolling. Only the look changes. Fields, values, Save/Release/completion buttons, F4 lookups and SAP requests stay exactly as they are.

## What changes on screen

1. **Header bar (top)**
   - Left: "Maintenance Order" label, large order number + description, then a row of small label/value pairs: Order Type, Priority, System Status, User Status (shown only where SAP gives a value; Create shows "New").
   - Right: existing action buttons (Save, Release, Technically Complete, etc.) as compact buttons, primary one in blue.
   - Equipment / Functional Location summary block on the right, from the order's own values.
   - No progress bar, costs or equipment photo, because SAP doesn't send that data. No invented numbers.

2. **Tab strip**: one thin underlined tab row (General Data, Operations, Components, Additional, Location, Control…), using the current tabs with counts in brackets where rows exist, e.g. "Operations (1)".

3. **General Data tab = dense 4-column card grid**
   - Existing header fields grouped into compact cards: Order Details | Reference Object | Planning Dates | Additional Data.
   - Label left, small input right (about 28px high), with F4 search icons inside inputs like the reference.
   - Long Text card below.
   - Operations and Components tables shown as compact previews under it, as in the reference, with their existing editable cells and toolbars. The separate tabs stay too.

4. **Compact density everywhere**: smaller fonts (12–13px), tighter row heights, light gray page background, white cards with thin borders, blue section titles. Uses the app's existing blue/white design colors.

5. **Fit to one page**: the screen fills the browser height. Header and tabs stay fixed, and only the content area scrolls if a laptop screen is too small. On 1366×768 and larger, General Data should fit without scrolling.

## Not included
- Key Information costs, Status Timeline, Attachments and Related Objects panels. SAP sends no data for these, so they would only show made-up numbers. I can add them later if you share the APIs.
- No changes to the Work Order data, requests or button behavior.

## Technical details
- Mainly `src/styles/work-order-workspace.css` (scoped `.work-order-*` classes, semantic tokens only) and the layout JSX in `src/pages/CreateWorkOrder.tsx` (header block, card grid wrapper, tab labels with counts). State, payload builders and `sapWorkOrder*` libs are untouched.
- Viewport layout: `h-[calc(100vh-appHeader)] flex flex-col`, content `overflow-auto` with `min-h-0`.
- Verify with Playwright at 1366×768 and 1280×800 for Create, Edit (210000000295) and Display, then run the existing Work Order tests.
