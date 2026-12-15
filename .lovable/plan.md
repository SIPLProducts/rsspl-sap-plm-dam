# Work Order Display — Withdrawn Quantity

## Requested change
Add **Withdrawn Quantity** to **Components → Gen. Data** in Work Order Display, beside Requirement Quantity, using each component row’s **WITHD_QUAN** response value.

## Implementation
- Add a Display-only, read-only column without altering the shared Create or Change table columns.
- Read `WITHD_QUAN` from the already-loaded component response using the existing case-insensitive scalar reader.
- Preserve numeric zero and the received value; show the existing empty-value indicator when SAP omits the field. Do not hardcode `5.000` or calculate a replacement value.
- Keep all other columns, Purchasing view, popups, scrolling, response mappings and functionality unchanged.

## Technical safeguards
The current General Data table uses a fixed column list, which does not include `WITHD_QUAN`. Add the new column only when `isDisplayMode` is true and give it a stable identity. Do not add the field to form drafts, request templates or Save payloads; no additional API calls are needed.

## Verification
- Test response extraction with `WITHD_QUAN: 5.000`, zero, a decimal string and a missing field.
- Check the Display table with multiple components to confirm each quantity belongs to its own row, including horizontal scrolling on a narrow screen.
- Confirm Create and Change remain unchanged and the Display request remains identical.
