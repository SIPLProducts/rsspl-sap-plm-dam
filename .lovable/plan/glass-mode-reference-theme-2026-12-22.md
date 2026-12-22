# Glass Mode reference theme

## Goal

Restyle only Glass Mode to closely match the first reference screenshot: a deep teal application shell, vivid gold accents, a pale content background, and lightly frosted off-white panels. Preserve the existing layout, navigation, forms, data, SAP behavior, and all Light/Dark themes.

## Confirmed current state

- `src/index.css` currently gives Glass Mode a warm cream palette, a fixed living-room photo background, cream translucent panels, and black active navigation.
- Glass Mode is already applied through the existing `html.glass` theme class; the theme menu and saved theme selection need no behavioral changes.
- The shared sidebar and header use semantic theme variables, while Work Order and Notification workspaces have additional module-specific surface and title styles.

## Visual changes

1. **Reference palette**
   - Replace the warm brown/cream Glass tokens with deep teal sidebar/header colors, white shell text, gold accents, dark teal foreground text, and a cool off-white content background.
   - Use gold for active navigation, section-heading highlights, selected details, and small decorative accents; retain existing semantic success, warning, and error colors.

2. **Background and glass surfaces**
   - Remove the photo backdrop from Glass Mode only and use the reference’s pale, neutral workspace with restrained teal/gold ambient decoration.
   - Make cards and panels predominantly off-white with measured transparency, approximately 18–24 px backdrop blur, subtle saturation, thin light borders, soft shadows, and rounded corners.
   - Keep panels opaque enough for form values, tables, and long text to remain readable.

3. **Sidebar and top bar**
   - Apply the deep teal treatment to the sidebar and top bar, with white navigation text, gold active pills/markers, restrained hover states, and subtle separators.
   - Recreate the reference’s gold sweeping accents at the sidebar’s lower edge and the header’s upper-right area using decorative CSS that cannot intercept clicks.
   - Style the Plant and Role selectors plus theme/logout controls as light frosted controls without changing their contents or behavior.

4. **Cards, section bars, and controls**
   - Match the reference’s teal section-title bars with gold icon/corner accents in the existing Work Order and Notification workspaces, while retaining their current dimensions and layout.
   - Give inputs, selectors, tabs, tables, menus, dialogs, and popovers coordinated translucent surfaces, thin borders, readable text, and visible teal/gold focus and selected states.
   - Preserve existing button variants and their actions; adjust only their Glass Mode presentation where needed for consistency and contrast.

5. **Responsive and accessibility safeguards**
   - Keep decorative accents behind content and prevent them from creating overflow or blocking interaction.
   - Maintain compact mobile navigation, horizontal table scrolling, keyboard focus visibility, readable contrast, reduced-motion behavior, and existing print rules.

## Technical approach

- Centralize the new Glass palette and shared surface rules under `html.glass` in `src/index.css`, using semantic variables for reuse.
- Add narrowly scoped Glass overrides in the existing Work Order and Notification workspace stylesheets only where their more specific rules require it.
- Do not change form state, API configuration, request builders, routes, validation, SAP calls, authentication, database records, or application data.
- Do not alter Light or Dark selectors, component behavior, or printed forms. The existing photo asset can remain unused; no new imagery is required.

## Verification

- Compare Glass Mode against the first reference on the Dashboard and a Work Order screen, then check a Notification form, tables, dropdowns, dialogs, and confirmation messages.
- Exercise the running app at desktop, the current narrow Windows-like viewport, and mobile width; confirm no clipping, unintended wrapping, blocked clicks, or lost horizontal table scrolling.
- Switch among Light, Glass, and Dark, reload to confirm the selected theme persists, and verify the other themes and print presentation remain unchanged.
- Review the latest build result and fix any errors introduced by the styling changes. No live SAP operation is needed for this visual update.
