# Remove bar charts from Measuring Documents

Remove the two bar charts ("By Characteristic" and "By Equipment") from the Measuring Documents list screen. Nothing else changes: filters, the table, data loading and SAP calls stay as they are.

## Pie chart
"By Point" is a pie chart, not a bar chart, so it stays. It will be shown on its own in the space the three charts used to share. If you want it removed too, say so.

## Technical details
- `src/pages/MeasuringDocuments.tsx`: delete the two bar chart cards and drop the now-unused BarChart/Bar/XAxis/YAxis/CartesianGrid imports. Keep the pie card. Remove the now-unused `charData`/`equipmentData` calculations only if nothing else uses them.
