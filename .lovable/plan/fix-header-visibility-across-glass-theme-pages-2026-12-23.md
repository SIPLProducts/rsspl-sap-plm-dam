# Fix header visibility across Glass Theme pages

## Confirmed cause
The Glass Theme rules in `src/index.css` target every HTML `header`, its direct child containers, buttons, and decorative `::after` element. They apply the application's teal-and-gold top-bar treatment to unrelated page and document headers.

The attached screenshot shows the Material Issue Slip document header. `MaterialSlipScreen.tsx` uses a plain `header` with dark text, so these global rules place dark company and document titles on a dark teal background and add the unwanted gold decoration.

The same selectors also match headers used by Gate Pass dashboards, Requisition Letter dashboards, and Calibration recording and display screens. Fix the shared styling scope rather than patching each title individually.

## Changes
1. Give the top navigation header in `AppLayout.tsx` an explicit, dedicated styling class.
2. Restrict all top-bar-specific Glass Theme rules to that class, including the background, decorative gold shape, sticky positioning, overflow, child containers, button colors, and Plant/Role/theme controls. Restrict the associated header-container blur treatment to the same top navigation container.
3. Keep ordinary page and document headers on their existing surfaces, with their existing text colors and layouts. Do not apply a universal white-text override to headings.
4. Audit all page-title patterns and shared header components. Address any additional confirmed Glass-only contrast issue with the smallest locally scoped presentation change.
5. Preserve Light and Dark appearance, the Glass top navigation design, logos, tables, controls, and existing printed document layouts. No changes to SAP configuration, requests, payload mappings, validations, permissions, or data.

## Verification
- Reproduce the Material Issue Slip preview using intercepted test responses, with no live SAP writes; check company name, address, logo, and slip title for readable contrast and absence of top-bar decoration.
- Check both Material Issue and Material Return slips, Gate Pass and Requisition Letter dashboards for RGP and NRGP, and Calibration recording, results display, and usage-decision display headers.
- Audit remaining routes and inspect representative Dashboard, Notification, Work Order, Order Confirmation, Equipment, and settings titles for readable Glass Theme headings.
- Confirm the main top navigation retains its teal/gold styling and that theme selection, Plant/Role controls, and navigation still work.
- Check desktop and narrow mobile layouts for clipping and overflow.
- Compare affected headers in Light and Dark themes and under print media, ensuring the Glass decoration does not leak into document output.
- Run relevant existing tests and check the latest build results. Use browser visual and computed-style checks for styling; do not add markup or snapshot-only tests.

## Technical scope
Expected primary changes: `src/components/layout/AppLayout.tsx` and `src/index.css`. Change individual pages only if the audit confirms a separate contrast problem that the shared scope correction cannot resolve.
