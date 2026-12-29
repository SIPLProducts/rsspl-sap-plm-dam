# Improve Change Work Order header card visibility

## Scope

Improve only the two top header cards selected by you:

- The summary card containing the order title, summary fields, statuses, Save and Cancel.
- The Order Type, Order Number and Description strip directly beneath it.

Leave the General Information cards, tabs, other screens and printed forms unchanged.

## Confirmed current appearance

Both header cards already have borders and rounded corners. Glass theme overrides their border color with a light translucent edge, which gives limited separation from the pale background. The summary card also has an existing subtle gold gradient.

## Visual changes

1. Give both cards a clearer, theme-matched border and restrained shadow so their edges stand out against the page.
2. Add a subtle primary-color edge highlight to the summary card while retaining Glass theme’s teal/gold character.
3. Add a small, consistent gap between the summary card and the field strip so they read as distinct cards rather than touching surfaces.
4. Refine the field strip’s internal spacing without changing field widths, labels, values or controls.
5. Preserve Equipment in the Order Type row, Functional Location in the Maintenance Plant row, and User Status beside System Status. Keep full status wrapping and mobile stacking.

## Technical details

- Use Change-only selectors for `.work-order-page-heading` and `.work-order-central-header` in `src/styles/work-order-workspace.css`.
- Use existing semantic colors for borders, highlights and shadows; do not introduce hardcoded colors or change global theme rules.
- Keep the rendering, field bindings, API mappings, validation, SAP requests, Save and Cancel logic unchanged.
- Do not add borders around individual summary fields or restyle the cards below the tabs.

## Verification

- Review both cards at desktop, tablet and phone widths in Light, Dark and Glass themes.
- Check clear edges, separation, readable labels, long values and no clipping or overlap.
- Confirm field alignment, button usability, disabled notification cards, and unchanged Create/Display appearance.
- Run relevant existing Work Order control tests and check compilation.
- No publishing, live SAP writes or QAS deployment.
