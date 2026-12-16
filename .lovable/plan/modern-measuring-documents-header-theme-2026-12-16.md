# Modern Measuring Documents header theme

## Requested change
Give the pictured Measuring Documents table a coordinated professional palette with distinct header groups and high-contrast light text, without changing its layout or functionality.

## Color treatment
- **Emerald:** Select, Measuring Document, Measuring Point, and Mea. Point Description—the fixed identification columns.
- **Deep teal:** Measuring position, Equipment, Date, and Time—the measurement context.
- **Steel blue:** Reading, Difference, and Annual Estimate—the measurement values.
- **Emerald:** Created By, Created On, and Cancelled—the record details, tying the palette together.
- Use solid, restrained backgrounds and one consistent light text color rather than unrelated colors for every column.

## Implementation
- Extend the existing semantic header tokens with teal and steel-blue roles, keeping backgrounds opaque in light and dark themes.
- Assign presentation-only header groups using the existing column definitions; apply the same scoped styling to fixed and scrolling headers.
- Preserve the visible Select All checkbox and its checked, unchecked, indeterminate, disabled, and focus states.
- Keep existing font sizes, row heights, spacing, widths, frozen offsets, column order, and horizontal scrolling unchanged.
- Limit changes to Measuring Documents screen headers; body rows, other tables, printed forms, filters, navigation, Reverse Indicator Set, and SAP requests remain untouched.

## Technical details
The table already has a scoped `measuring-documents-table` class and an emerald header override in `src/index.css`. Extend that scoped treatment with semantic tokens and header group attributes in `src/pages/MeasuringDocuments.tsx`. Account for the existing global `!important` header and sticky-header backgrounds so all group colors remain visible during scrolling.

## Verification
- Check each group's actual text/background contrast, targeting at least 4.5:1 in both themes.
- Inspect desktop and narrow-screen views before and after horizontal scrolling; confirm consistent group colors, opaque frozen headers, and unchanged alignment.
- Verify individual selection and Select All with controlled records, run existing Measuring Documents tests, and check preview errors without performing live SAP writes.