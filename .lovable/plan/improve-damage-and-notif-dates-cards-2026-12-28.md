# Improve Damage and Notif. dates cards

## Scope
Restyle only the **Damage** and **Notif. dates** cards in **Change Work Order**. These are section cards, not clickable tabs. Keep their fields and existing interactions unchanged.

## Presentation changes
- Add a narrowly scoped styling hook for these two cards in Change mode only.
- Give both headings consistent height, readable contrast, aligned text and a restrained accent matching the current theme.
- Reserve space for the gold corner accent in Glass theme so it cannot interfere with the heading text.
- Keep the card body clean, with clearly readable labels, visible input borders and consistent spacing.
- Make existing editable fields look editable and give their existing focus state clear visual feedback. Preserve any intentionally read-only or disabled controls; do not bypass their rules.
- Keep both cards aligned on wider screens and neatly stacked on smaller screens without changing surrounding cards.

## Technical details
- Scope new styles to Change mode and the existing Damage / Notif. dates section identities in `src/styles/work-order-workspace.css`.
- If a dedicated styling hook is needed, add it only to these sections in the shared renderer in `src/pages/CreateWorkOrder.tsx`.
- Do not alter field rendering, values, state handlers, lookups, time/date controls, validations or SAP request builders.
- Leave Create, Display, other cards, top tabs, navigation and actions unchanged.

## Verification
- Check both cards in Light, Dark and Glass themes at desktop and narrow widths using controlled Work Order data.
- Confirm headings remain visible, controls retain their current enabled/read-only state, and editing still updates the same displayed fields.
- Check adjacent cards and Create/Display to confirm the scoped styling does not affect them.
- Run relevant existing Work Order checks and confirm compilation is clean. No live SAP writes or QAS deployment.
