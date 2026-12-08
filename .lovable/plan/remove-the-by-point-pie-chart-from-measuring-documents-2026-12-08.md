# Remove the "By Point" pie chart from Measuring Documents

Remove the last remaining chart, "By Point", from the Measuring Documents screen, so no charts are shown there. The summary cards, filters, table and SAP data stay exactly as they are.

## Technical details
- `src/pages/MeasuringDocuments.tsx`: delete the Charts grid block (pie card), the `pointData` calculation and the now-unused recharts imports. Keep `charData` (used by the summary cards).
