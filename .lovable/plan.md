# Remove technical keys from Notification planning fields

## Scope
Update only the **Planning & Responsibilities** fields shown in the screenshot on the Notification screen. The current UI exposes `INGRP`, `IWERK`, `GEWRK`, and `SWERK` in two labels and four empty-field placeholders.

## UI changes
- Change **Planner Group / Planning Plant (INGRP / IWERK)** to **Planner Group / Planning Plant**.
- Change **Work Centre / Plant (GEWRK / SWERK)** to **Work Centre / Plant**.
- Replace the empty input placeholders `INGRP` and `GEWRK` with **Planner Group** and **Work Centre**.
- Replace the empty dropdown placeholders `IWERK` and `SWERK` with **Planning Plant** and **Plant**.
- Keep the existing layout, control sizes, loading text, option descriptions, and accessible field names unchanged.
- Do not alter actual entered or API-returned values; only the static technical key text is removed.

## Preserved behavior
- Retain the existing `INGRP`, `IWERK`, `GEWRK`, and `SWERK` state bindings, lookups, validation, and Create/Change payload mappings.
- Make no changes to API settings, request templates, response handling, or other screens and fields.

## Verification
- Add a focused UI assertion that the planning section shows the friendly labels/placeholders and none of the four technical keys as static field text.
- Run the relevant Notification tests, including existing payload-mapping tests.
- Check the shared Notification planning section in Chromium in editable and read-only modes, confirm selections and manual entry still work without live SAP writes, and verify there is no layout overflow.
