# Gradient buttons and sidebar, like the HBL reference

Give the buttons and the sidebar the bright gradient look from your HBL screenshots. This applies across the whole app and in all looks: Light, Dark and Glass.

## Buttons (every screen)

Each kind of button gets its own gradient, with a soft glow and a slight lift when you point at it:

- **Main buttons** (Save, Create, Submit, Open): green gradient, like "Sync".
- **Refresh, Edit, Display and other secondary actions**: blue gradient, like "Refresh".
- **Print / PDF / Export**: teal gradient, like "PDF".
- **Reset / Cancel-type warning actions**: orange-amber gradient, like "Reset".
- **Delete / Reject**: red gradient.
- **Outline and plain text buttons**: stay light. When you point at them they get a faint tint in the same colour family.
- The selected Create / Edit / Display switch on Work Orders uses the green gradient.

## Sidebar

- **Background:** a deep vertical gradient, dark navy-slate at the top into deep emerald at the bottom, like the reference header.
- **Selected menu item:** a glowing green-to-teal gradient pill with the amber marker on the left. Other items get a faint glassy tint when you point at them.
- **Section headings:** a muted colour. Divider lines are soft.
- **"Connected to" box:** a frosted glass card.
- In **Glass** look, the sidebar is see-through with blur over the background glow, like the second reference.

## Not changing

- No layouts, text, fields, routes or SAP behaviour change.
- Printed forms stay plain black and white.

## Technical details

- Add gradient and glow tokens to `src/index.css` for Light, Dark and Glass: `--gradient-primary`, `--gradient-info`, `--gradient-teal`, `--gradient-warning`, `--gradient-danger`, `--gradient-sidebar`, `--shadow-glow-*`.
- Map them in `tailwind.config.ts`.
- Update the `default`, `secondary` and `destructive` variants in `src/components/ui/button.tsx` to use the gradients. Add `info`, `teal` and `warning` variants.
- Point existing buttons at the matching variant: Refresh/Edit/Display get `info`, Print/PDF/Export get `teal`, Reset gets `warning`. I'll find these by label and only change the `variant` prop.
- Sidebar styling goes in `AppSidebar.tsx`, using the tokens only, with no hardcoded colours.
- Work Order and Notification scoped CSS keeps working; I'll only update its `--primary` overrides so the buttons pick up the gradients.
- I'll check with screenshots in Light, Dark and Glass on Dashboard, Work Orders and Notifications.
