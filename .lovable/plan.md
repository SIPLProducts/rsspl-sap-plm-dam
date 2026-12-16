# Distinct Measuring Documents table headers

## Requested change
Apply a deep emerald background and contrasting light text consistently to every header in the pictured **Measuring Documents** table, including Select and the frozen columns through **Mea. Point Description**.

## Implementation
- Use semantic header color tokens based on the existing enterprise emerald palette, with readable equivalents in light and dark themes.
- Keep all header backgrounds opaque and identical across frozen and horizontally scrolling columns, including during hover and selection.
- Keep the Select All checkbox visible in checked, unchecked, and disabled states against the new background.
- Preserve existing header height, spacing, typography, column widths, alignment, frozen offsets, and scrolling behavior.
- Make no changes to table content, filters, selection, navigation, Reverse Indicator Set, or SAP requests.

## Technical details
- Scope the styling to the Measuring Documents table in `src/pages/MeasuringDocuments.tsx`; do not restyle other tables or printed forms.
- Define semantic colors and scoped screen-only rules in `src/index.css`.
- The existing global header and sticky-header rules use `!important`; the scoped rules must override both consistently rather than relying on per-cell background classes.
- Leave the existing frozen-column measurement and body-cell styling untouched.

## Verification
- Check actual header colors and text contrast in both themes, targeting at least 4.5:1 for header text.
- Verify horizontal scrolling at desktop and narrow widths: headers remain opaque, aligned, and consistently colored across the Description boundary.
- Exercise individual selection and Select All with controlled data; run existing Measuring Documents tests and check preview errors without performing live SAP writes.