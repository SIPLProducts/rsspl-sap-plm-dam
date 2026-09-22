# Clean professional sidebar color refresh

## Visual update
- Replace the current near-black sidebar surface with a light, cool graphite-gray palette that fits the application’s existing white and pale-gray interface.
- Use restrained Renvion teal for the selected menu indicator, active icon, and focus states rather than covering the whole sidebar in teal.
- Use dark charcoal text and icons for strong readability, with softer gray section labels and subtle borders to preserve hierarchy.
- Keep the existing white logo backing so the Renvion mark remains crisp and clearly visible.
- Retain the current Sora and Manrope sidebar typography, compact spacing, and professional depth treatment.

## Scope protection
- Change only semantic sidebar color and surface styling.
- Preserve the sidebar width, logo size and position, menu order, labels, icons, links, permissions, active-route logic, section toggles, compact mode, scrolling, and SAP selector behavior.
- Do not alter page content, routes, data, integrations, or any other application functionality.

## Verification
- Check expanded and compact sidebar states in the live preview.
- Confirm readable text and icons, visible active and hover states, logo alignment, section toggles, navigation, and SAP selector styling.
- Check desktop and narrow viewport layouts for clipping or overlap.

## Technical details
- Express the new palette through the existing semantic sidebar tokens in the global design system rather than hardcoded menu colors.
- Keep transitions subtle and retain reduced-motion support.
