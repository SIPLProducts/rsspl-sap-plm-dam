# Professional Renvion sidebar refresh

## Visual update
- Restyle only the sidebar using the selected **Professional depth** direction and Graphite Teal palette: `#172326`, `#243438`, `#2F6C70`, and `#EAF4F3`, expressed through semantic sidebar tokens.
- Use a restrained graphite-to-teal vertical surface with subtle depth, fine borders, and high-contrast foreground colors rather than the current bright teal treatment.
- Keep the real Renvion logo in its existing position, with a clean light backing so it remains crisp and legible.
- Apply Sora to sidebar headings and Manrope to sidebar navigation text without changing typography elsewhere.
- Refine section labels, chevrons, icons, normal rows, hover states, and the selected row with precise spacing and a subtle teal indicator.
- Restyle the SAP connection selector to match the darker sidebar while keeping its content and behavior unchanged.

## Scope protection
- Preserve the sidebar width, menu order, labels, icons, permissions, links, section expand/collapse behavior, compact mode, and SAP selector logic.
- Do not change dashboard content, routes, data, integrations, page layouts, or any other functionality.
- Keep the existing compact density so all current navigation remains practical on shorter screens.

## Verification
- Check the sidebar in expanded and collapsed modes on desktop and narrow viewports.
- Confirm the logo, text, icons, group labels, active item, hover states, and SAP selector remain clearly visible and aligned.
- Verify navigation, section toggles, sidebar collapse/expand, role filtering, and SAP selection still work.

## Technical details
- Update the semantic sidebar color and depth tokens in the global design system rather than hardcoding colors in menu markup.
- Limit structural class changes to the sidebar component and load the selected sidebar fonts without affecting application-wide typography.
- Respect reduced-motion preferences and keep transitions subtle at roughly 120–180ms.
