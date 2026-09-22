# Reference-Matched Sidebar Palette

## Goal
Match only the sidebar to the colors visible in the provided reference image. Preserve the rest of the application exactly as it is.

## Changes
- Replace the current evergreen sidebar colors with the reference palette sampled from the image:
  - deep blue-teal base centered on `#25565F`
  - medium teal surfaces around `#397079` and `#336871`
  - muted aqua accents around `#79AFAC` and `#89C2BC`
  - off-white text and logo backing around `#F9FBFB`
- Apply only those shades to the sidebar background, top area, borders, section labels, menu text and icons, selected and hover states, scrollbar, and SAP connection selector.
- Reproduce the reference’s subtle lighter-to-deeper teal treatment without introducing unrelated hues.
- Keep contrast clear for all text, icons, the Renvion logo, and compact-sidebar controls.

## Preserve Unchanged
- Sidebar dimensions, spacing, alignment, typography, logo size and position.
- Menu order, labels, icons, links, permissions, collapsible sections, compact mode, scrolling, and SAP selector behavior.
- All page content, cards, charts, buttons, forms, headers, data, routes, and SAP integrations.

## Verification
- Compare the expanded sidebar visually against the reference image.
- Check selected, hover, focus, and SAP selector states use only the approved palette.
- Verify compact mode, logo alignment, readability, navigation, and section toggles.
- Confirm no page-area colors or functionality changed.
