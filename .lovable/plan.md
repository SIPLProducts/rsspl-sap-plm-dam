# Move Breakdown Duration beside Breakdown Indicator

## Change
- In Notification Create/Edit → Malfunction data, move the existing **Breakdown Duration** field out of **Start / End** and into the **Breakdown** section below it.
- Place it immediately beside **Breakdown Indicator (MSAUS)**, with **Breakdown Duration Unit** following it. On narrow screens, stack these controls in that order.
- Show Breakdown Duration only once. Preserve all other fields, including the existing End of Malfunction Date and Effect controls, and retain the current styling.

## Technical details
- The shared workspace currently includes the configured duration field in its ordered Start / End fields; its Breakdown section already contains the indicator and an unmapped duration fallback.
- Identify the duration control by its configured `DOWNTIME` key or normalized Breakdown Duration label, exclude only that control from Start / End rendering, and reuse its existing control in Breakdown.
- Keep the existing blank, read-only fallback when no duration field is mapped. Do not move or change the duration-unit field.
- Make this a presentation-only change: preserve form state, API hydration, request templates, payload values, validation, and Create/Save behavior.

## Verification
- Add placement checks confirming duration appears once in Breakdown, immediately after the indicator, and no longer appears in Start / End.
- Check configured key/label matching and the unmapped fallback, while retaining Effect/date placement and other fields.
- Verify Create/Edit value retention, wide/narrow layouts, relevant Notification tests, and preview errors without performing live SAP writes.