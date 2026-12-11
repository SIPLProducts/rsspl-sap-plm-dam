# Fix Display Document on Measuring Documents

## Cause (confirmed)
API Settings holds two active Display APIs for the same SAP address:
1. **"Measuring Document Display"**, an older built-in entry whose request is `{"MEASDOC": ""}`.
2. **"Display Measuring Documents"**, your working one, whose request is `{"display": {"MEASDOC": "166"}}`.

The screen picks the first match, which is the older entry. So it sends `{"MEASDOC":"166"}` without the `display` wrapper, and SAP replies with nothing. Postman and API Settings use your entry, which is why they work.

## Fix
- When more than one Display API is active, the screen uses the one whose request has the `display` wrapper. Your entry is used, and the screen sends exactly what Postman sends: `{"display":{"MEASDOC":"<selected record>"}}`.
- If only the older entry exists, it keeps working as it does today.
- No API Settings entries are changed or deleted, and no other screen or request changes.

## Technical details
- `src/lib/sapMeasuringDocumentDisplay.ts`: in `selectMeasuringDocumentDisplayConfig`, filter matching configs as today, then prefer one whose body template has a `display` object key (case-insensitive), else the first.
- Test: with both configs present (older first), the selected config is the `display`-wrapped one and the payload equals `{"display":{"MEASDOC":"166"}}`.
- Browser check with a stubbed proxy: tick a row, press Display Document, and confirm the sent body and that the returned fields render.
