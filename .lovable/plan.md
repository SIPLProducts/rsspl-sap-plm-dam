# Notification screen visual redesign

## Design direction
Use a polished enterprise look: white surfaces, soft gray separation, restrained blue accents, clear headings and consistent controls. Choose **Manrope** for Notification headings and form text, with monospace retained for notification numbers and other identifiers. Apply typography only to this workspace so other screens stay unchanged.

Keep the familiar SAP field grouping, but improve alignment, spacing and hierarchy rather than introducing a different workflow.

## Scope
Redesign **Create Notification and Edit Notification**, including all five existing tabs: **Notification, Malfunction data, Items, Tasks and Activities**, plus the nested **Items / Causes** views.

The separate Notification list/display page, global navigation and other modules remain unchanged.

## Visual changes
1. **Page header and actions**
   - Create a clean, compact title and action area with consistent button heights, icon sizes and spacing.
   - Preserve the SAP header labels and arrangement: Notification number/type/description, Notific. Status, then Order.
   - Make long descriptions and status values readable without overlapping adjacent fields.
   - Keep existing disabled actions disabled; retain all current handlers and messages.

2. **Tab navigation**
   - Use a clearly visible active-tab underline, restrained blue accents and consistent spacing.
   - Make the tab strip horizontally scrollable on narrow screens without making the entire page scroll sideways.
   - Give Items / Causes a complementary, compact secondary tab treatment.

3. **Fields and sections**
   - Use full-width, unframed sections with subtle dividers rather than nested cards.
   - Align labels and controls in responsive field grids: one column on phones, two when space permits and three on wide screens.
   - Standardize input heights, label hierarchy, focus outlines and read-only appearances while retaining every field's current editable/disabled state.
   - Keep Description and Breakdown Indicator together; retain Long Text as a spacious, full-width field.
   - Polish Equipment and Functional Location search controls and their code/description presentation without changing selection or automatic detail fetching.
   - Keep previously removed fields, tabs, Additional Notes and attachments hidden.

4. **Items, Causes, Tasks and Activities tables**
   - Improve column headings, cell spacing, input alignment, row separation and hover/focus visibility.
   - Use stable serial-number and action-column widths, with clear icon-only remove controls and tooltips.
   - Keep wide tables scrollable inside their own area; do not hide columns or create duplicate mobile forms.
   - Restyle existing Add controls and existing loading/error/empty states without changing their availability or behavior.

5. **Responsive and accessible presentation**
   - Ensure buttons wrap neatly and controls remain usable on phone, tablet and desktop layouts.
   - Keep labels, keyboard navigation, focus indicators and dialog behavior intact.
   - Use restrained transitions that respect reduced-motion preferences.

## Functionality that must remain unchanged
- All API configurations, endpoints, integrations, request counts, CSRF flows and payload builders.
- Dynamic SAP values, field bindings, validation, save guards and Edit loading/edit-retention behavior.
- F4 lookup dependencies, automatic detail fetching and QR workflows.
- Add/remove behavior, original SAP row identifiers, metadata, ordering and display-only serial numbering.
- Existing confirmations, response messages and action permissions.
- No new business actions, invented values, status substitutions or live SAP writes during testing.

## Technical approach
- Limit changes to Notification presentation markup and styling in `CreateNotification.tsx`, `NotificationWorkspace.tsx` and `NotificationHeader.tsx`; avoid changing shared action components that would affect the separate Display page.
- Reuse existing shadcn controls and semantic HSL design tokens for surfaces, text, borders, primary actions and focus states. Do not change global color/font defaults.
- If additional styling is necessary, scope it to the Notification workspace. Load the chosen font without editing unrelated page metadata or importing remote URLs through CSS.
- Preserve element IDs, accessible names, field grouping, conditional rendering, state and event handlers. Any necessary wrapper changes must retain existing test queries and label associations.

## Verification
- Run Notification header/workspace, Create/Edit, row-schema, F4 and action regression tests, followed by the existing suite as practical.
- Check the preview's current build results and browser errors.
- Review both Create and Edit across all tabs using controlled API responses, including realistic long labels/status values and populated tables.
- Exercise F4 selection and automatic detail loading, tab switching with retained edits, row additions/removals, and controlled Create/Save request capture with UI readback.
- Confirm captured request values and shapes remain unchanged, including original SAP IDs and hidden configured values. Do not send test writes to live SAP.
- Inspect narrow and wide layouts for overlaps, clipped controls and page-level overflow before reporting completion.