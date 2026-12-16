# Freeze Measuring Documents columns through Description

## Requested change
On **Measuring Documents**, keep these columns fixed during horizontal scrolling:
1. Select checkbox
2. Measuring Document
3. Measuring Point
4. Mea. Point Description

Allow **Measuring position** through **Cancelled** to scroll horizontally in the existing table container.

## Implementation
- Apply sticky left positioning to the matching header and body cells, using cumulative offsets measured from the rendered header widths so the existing column widths and alignment are preserved.
- Recalculate offsets when the table or frozen columns resize.
- Keep fixed cells opaque and visually consistent with normal, hovered, and selected rows. Add a subtle semantic-token separator at the right edge of Description; keep later columns non-sticky.
- Preserve column order, row content, filters, search, Select All, individual selection, Create Document, Display Document, Reverse Indicator Set, loading/empty states, and all SAP requests and response handling.

## Technical details
- Change only the presentation and measurement logic in `src/pages/MeasuringDocuments.tsx`, following the established measured-offset pattern used by Order Confirmation.
- Do not change measuring-document API helpers, payloads, selection identities, navigation destinations, or reverse-document behavior.
- Add focused coverage in `src/test/measuringDocumentFrozenColumns.test.tsx` for header/body offsets, the Description boundary, scrolling columns, and checkbox behavior.

## Verification
- Run the new frozen-column test and existing measuring-document tests.
- Check desktop and narrow-screen horizontal scrolling in the browser with controlled data: the four leading columns remain visible and aligned while later columns move underneath them.
- Exercise individual selection, Select All, and Display Document navigation; do not perform a live SAP reverse/write operation.
