# App-wide SAP-style tables

Make every table in the app look like the reference Operations table.

## Look
- Font: SAP's "72" style font, using the free lookalike "IBM Plex Sans" (the real 72 font cannot be bundled). Used for table text, and for the rest of the app too so everything matches.
- Table sits in a white rounded card with a thin border. The title sits at the top left (with optional icon and count, e.g. "Operations (8)"). Outlined Add / Delete / Mass Change style buttons sit at the top right.
- Header row: light grey background, 13px regular dark-grey labels, no bold, about 32px tall. Labels are no longer all capitals, so the Work Orders list headers read "Order Number", not "ORDER NUMBER". The Select column becomes a plain checkbox.
- Rows: about 28px tall, 13px text, thin light dividers, soft blue tint on hover, blue tint on selected rows.
- Checkbox column on the left and an optional ">" arrow column on the right, where the screen already has select or open actions.
- Numbers aligned right (Duration, Quantity). Status shown as soft pills: green for Completed, blue for In Process, grey for Open.
- Works in the Light, Dark and Glass looks using the existing theme colors.

## Scope
- Applies to all tables that use the shared table component: Notifications, Work Orders, Equipment, Functional Locations, Gate Pass reports, Material slips, API Settings and others.
- Work Order Operations/Components tables use their own styling. They get the same look.
- No columns, data, buttons, filters, or SAP behaviour change. Printed forms keep their current print styling.

## Technical details
- Load IBM Plex Sans in `index.html`. Set it as the base font in `src/index.css` and `tailwind.config.ts`.
- Restyle `src/components/ui/table.tsx`: h-8 head with `bg-muted/60`, `font-normal text-[13px]`, `px-3`; cells `px-3 py-1.5 text-[13px]`; `hover:bg-primary/5`; `data-[state=selected]:bg-primary/10`.
- Add a small `TableCard` wrapper (title, count, actions slot) and a `StatusPill` helper, used only where a title already exists.
- Align the `.work-order-*` table rules in `work-order-workspace.css` to the same tokens.
- Print CSS is left untouched.
