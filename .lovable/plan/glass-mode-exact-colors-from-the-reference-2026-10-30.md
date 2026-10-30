# Glass mode: exact colors from the reference

Colors sampled directly from your screenshot. Only Glass mode changes.

## Exact colors
- Page background: deep navy-indigo `#0a0d85` (edges) blending to `#1533a2` (top-left glow) and `#281f91` (center/violet). Darker and less purple than now.
- Sidebar: solid-looking indigo card `#203295` (top) to `#2c2e9d` (bottom), with a thin light border and rounded corners, floating with a small gap from the edge like the reference.
- Active sidebar item: `#4965b0` soft lighter blue bar; icon squares `#2a3a9e` with light border.
- Cards/panels: `#3a3aae` at ~35% transparency over the background, thin light border.
- Top bar: transparent over the navy background.
- Accent blue (selected tabs, links): `#3b9cff`.

## Technical details
- `src/index.css` `.glass` tokens and `html.glass body` gradient replaced with the sampled hex values (converted to HSL).
- Sidebar override uses a vertical `#203295 → #2c2e9d` gradient instead of the current translucent purple, plus active/icon tile colors above.
- No layout, functionality or SAP changes; Light/Dark untouched.
