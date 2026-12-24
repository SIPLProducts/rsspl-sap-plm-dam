# Notification Header Card Refresh

## Design Direction
Refresh the Notification header shown in the screenshot with a compact, polished enterprise design: a soft emerald accent, a clear title/action row, and a subtly separated summary area. Use existing theme colors rather than introducing a new palette.

## Changes
1. **Title and actions**
   - Refine title size, weight and subtitle spacing for clearer hierarchy.
   - Keep Scan QR, Save and Cancel together, consistently sized and aligned on the right at wider widths.
   - Let actions wrap cleanly below the title on smaller screens without clipping or changing their order.
   - Preserve Change/Display titles, Close and the completed-notification warning.
2. **Summary area**
   - Add a subtle divider and lightly tinted surface beneath the title row, reducing the large empty-looking space.
   - Keep Notification number and short description as the main identity block, followed by Type, Notific. Status, Company Code and Maintenance Plant.
   - Align labels and values with consistent spacing; use gentle visual separators at wider widths and a tidy stacked/grid layout on smaller screens.
   - Keep the existing New placeholder and blank values; do not add sample values or inferred statuses.
   - Give populated status text a restrained theme-colored treatment, with long text remaining readable or accessible in full.
3. **Theme consistency**
   - Use existing semantic colors, borders, rounded corners and soft shadows.
   - Check Light, Dark and Glass themes; keep Glass's frosted teal/gold character.
   - Limit styling to this Notification header card, without changing other cards, tabs, forms or printed output.

## Functionality to Preserve
No changes to field values, status interpretation, permissions, QR scanning, Save/Cancel/Close actions, loading states, validations or SAP requests. The shared screen will receive consistent presentation in Create, Change and Display modes without altering their existing behavior.

## Technical Scope
Presentation-only changes in:
- `src/pages/CreateNotification.tsx` — header title and action layout.
- `src/components/shared/NotificationHeader.tsx` — summary presentation, retaining read-only values and accessible labels.
- `src/styles/notification-workspace.css` — locally scoped header styles and theme adjustments.

## Verification
- Check the running header with blank Create values, populated Change/Display values, long descriptions and multi-code statuses.
- Review wide and narrow layouts in Light, Dark and Glass themes, including action wrapping and completed-record warnings.
- Exercise existing header controls with controlled responses and check read-only summary values remain unchanged.
- Run focused existing Notification header/mode tests and review the build check after the final changes.
- Live SAP connectivity and QAS deployment are outside this visual refresh.
