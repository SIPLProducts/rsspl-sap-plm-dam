# Measuring Document – complete the Document data card

Match the SAP "Document data" box from your screenshot, in this order:

1. MeasurementTime (date / time) + Documtd after task — unchanged
2. Characteristic + description text beside it (e.g. "RUNNING_HOURS pump")
3. CharactUnit + unit description beside it (e.g. "Hours")
4. **Counter reading** (new, number box, right-aligned)
5. **Difference** (new, number box, right-aligned)
6. **TotalCtrReading** (new, read-only, right-aligned)
7. MeasRdg and Target value — kept, placed after TotalCtrReading
8. Valuation code (two boxes) — unchanged
9. Text + long-text button + Long text — unchanged

Same row height, label width and spacing as the existing rows.

## Not changed
Save/Cancel, initial screen, other cards, and anything sent anywhere. The new boxes are display/entry only (the screen is still sample-only, no SAP connection).

## Technical
Edit only `src/pages/CreateMeasuringDocument.tsx` Document data section using existing `Row`, `FIELD`, `W_STD`, `ReadText` helpers.
