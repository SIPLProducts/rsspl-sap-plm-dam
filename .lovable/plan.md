# Dark mode: same reference colors as Glass

Dark mode gets exactly the same colors as the Glass mode you approved, taken from your screenshot.

## What changes
- Page background: navy `#0a0d85` with `#1533a2` glow at the top left and a `#281f91` violet tint in the center.
- Sidebar: indigo `#203295` to `#2c2e9d` with a thin light border; active item `#4965b0`; icon squares `#2a3a9e`.
- Boxes: indigo `#3a3aae` at 35%, thin light border. Top bar transparent.
- Text white, secondary text light blue; accent blue `#3b9cff`.
- Difference from Glass: Dark has no frosted blur (plain, solid look).

## Technical details
- `src/index.css`: the Glass token block and `html.glass` body/sidebar/card/menu overrides become shared `.dark, .glass` / `html.dark, html.glass` selectors; the blur rules stay Glass-only.
- Light mode, print forms, functionality and SAP unchanged.
