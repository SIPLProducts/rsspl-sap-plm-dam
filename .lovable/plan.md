# Bright emerald & gold colors with Light / Dark / Glass looks

## What you will see
- **New colors everywhere:** emerald green is the main color (buttons, active tabs, links, highlights), bright green is used for gradients, and gold for accents and warnings. Backgrounds are soft off-white in Light and deep green-black in Dark.
- **Sidebar:** gets an emerald gradient to match, replacing the current teal.
- **Look menu in the top bar:** a small button (sun / moon / glass icon) with three choices:
  - **Light:** clean white cards on a soft background.
  - **Dark:** dark cards and text that's easy to read, for every screen including Work Orders, Notifications, popups and print previews on screen.
  - **Glass:** see-through frosted cards, top bar, sidebar and popups over a soft emerald/gold glowing background. It works on top of the dark colors.
- The app remembers your choice on that device. The first time, it follows the device's light/dark setting.
- Printed forms (Gate Pass, Material Slips) always print in plain light colors, so the paper stays readable.
- Nothing about fields, buttons, SAP calls or saved data changes.

## Technical details
- `src/index.css`: rewrite the `:root` and `.dark` color tokens to the emerald (#059669 / #10b981) and gold (#f59e0b) palette in HSL, plus gradient, glow and shadow tokens. Add a `.glass` class block that overrides `--card`/`--popover` with alpha values and adds a `--glass-blur` token. Add utility styles that give card, header, sidebar, dialog and popover surfaces `backdrop-filter: blur()` and translucent borders when `.glass` is set, and a radial-gradient body background.
- Theme: wrap the app in `next-themes` `ThemeProvider` (already installed) with `attribute="class"`, `themes={['light','dark','glass']}`, and `value={{ glass: 'dark glass' }}` so Glass gets both classes. Default is `system`, stored in localStorage.
- New `ThemeMenu` dropdown (shadcn DropdownMenu, lucide Sun/Moon/Sparkles icons) placed in the header in `AppLayout.tsx`.
- Sweep for hardcoded color utilities (`bg-white`, `text-gray-*`, `bg-[#...]`, etc.) in shared layout, Work Order, Notification and SweetAlert styles, and swap them to tokens so Dark and Glass render correctly. Work Order styles in `work-order-workspace.css` already use tokens.
- `@media print` forces light tokens and turns off blur.
- Light walk-through of the main screens in all three looks to catch unreadable text.
