# Glass mode: warm frosted "living room" look from the new screenshot

Glass mode changes from the navy blue look to the light, warm frosted look in your new screenshot. Dark mode keeps the navy blue colors, and Light mode stays as it is.

## What you will see in Glass
- Background: a soft, blurred photo of a warm, cozy living room (beige sofa, plants, wood) filling the whole screen. I'll generate a similar picture, since your screenshot is too small to reuse.
- Panels, cards, sidebar and top bar: milky frosted glass (cream `#f3ece2` at about 35%) with heavy blur, a thin white border and soft rounded corners, so the photo shows through.
- Text: dark warm brown-black `#2a2118`, with secondary text in taupe `#6c5946`.
- Active sidebar item and selected tabs: a black pill `#1a1a1a` with white text, like the active "Revenue" tab in the reference.
- Hover: a slightly brighter cream.
- Buttons keep their existing gradient colors.

## Technical details
- Generate `src/assets/glass-bg.jpg` (blurred warm interior) and set it as the `html.glass body` background, using a cover fit and a fixed position.
- `src/index.css`: split the shared `.dark, .glass` token block so Glass gets its own light warm tokens (light foreground variables, cream alpha card/popover/sidebar values, a black primary). Separate the `html.glass` overrides from `html.dark` ones (sidebar, cards, active item, icon tiles), and raise the blur to about 24px.
- Tailwind dark variants currently apply to Glass too. Glass is now light, so Glass is removed from the `darkMode` selector and the `.dark, .glass` sharing; this keeps text from turning white on cream.
- Print forms, functionality and SAP stay unchanged.
