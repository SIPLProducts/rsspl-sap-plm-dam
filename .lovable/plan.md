# Display Work Order inspection lot beside Equipment

## Scope
Add a read-only **Inspection Lot** value beside Equipment in the top header of Work Order Change and Display. Read it only from `LOT_NO` in the selected order's Work Order Fetch response. Leave Create and all other fields unchanged.

## Confirmed current behavior
- Change and Display share the header in `src/pages/CreateWorkOrder.tsx`.
- The existing detail fetch retains the full SAP response in `liveDetails`; no additional request is needed to obtain `LOT_NO`.
- The header currently has a four-column arrangement, with Equipment occupying the last position of the first row.
- The supplied response screenshot includes `LOT_NO`, but it is not currently rendered in the header.

## Implementation
1. Read the response-only `LOT_NO` from the selected order's fetched details, without falling back to request-template samples or inventing a value. Preserve its digits, including leading zeros.
2. Render it with the friendly label **Inspection Lot**, immediately beside Equipment in Change and Display. Keep Equipment and Inspection Lot within the existing Equipment header position so the remaining header fields retain their current rows and columns.
3. Use narrowly scoped spacing and wrapping for this pair. Preserve existing typography, Equipment value, header actions, and surrounding layout; allow the pair to stack on narrow screens without overflow.
4. Omit the Inspection Lot display when SAP returns a missing, null or blank value. If Equipment is absent but LOT_NO is present, still show the lot in that header position.
5. Keep LOT_NO read-only and out of form drafts, write builders and new payload mappings. Do not alter existing API requests, validations, loading/error handling, or Save behavior.

## Verification
- Check Change and Display using controlled Fetch replies with different lot values, leading zeros, and missing/null/blank LOT_NO; confirm there is no static or template-derived value.
- Confirm Create does not gain this header field, and existing Equipment and other header values remain unchanged.
- Verify the paired display in the browser at desktop and narrow widths, including Glass Theme, with no displaced header fields or overlapping actions.
- Run relevant Work Order header and payload regression tests and confirm compilation is clean.

## Technical boundaries
Changes are limited to the shared header presentation, narrowly scoped styles if needed, and focused regression coverage. No API configuration, database, function, request contract or other screen changes are required.
