# Glass mode: blue "Glossy" look like the screenshot

Only Glass mode changes. Light and Dark stay emerald/gold as now.

## What you will see in Glass
- Background: deep royal-blue to violet gradient (#0b1a8c → #2a1fa8 → #3b2bbf) with soft light glows, covering the whole app.
- Sidebar: translucent blue-violet panel with a thin light border; menu items as soft frosted rows, icons in small square frosted tiles; active item a brighter frosted highlight.
- Top bar: transparent blue with frosted search box and icon buttons.
- Cards, tables, popups: semi-transparent indigo panels (white ~8%) with thin white borders and blur, white text, light-blue muted text.
- Accent/primary color in Glass: bright blue (#3b9cff); badges keep green/yellow/red bright tones.
- Buttons keep their existing gradient colors.

## Technical details
- `src/index.css`: override the `.glass` block tokens (background, card, popover, primary, muted, border, sidebar-* tokens) to blue/violet HSL; replace `html.glass body` radial gradient with blue/violet gradient; tune glass surface alpha and sidebar styles (`[data-sidebar="sidebar"]`, menu buttons, active state).
- Scoped Work Order glass overrides in `work-order-workspace.css` updated to follow the same tokens.
- Print styles untouched; no functionality or SAP changes.
