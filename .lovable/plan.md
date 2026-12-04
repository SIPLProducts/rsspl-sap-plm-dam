# Measuring point search on Create Measurement Document

Matches the SAP flow in your screenshots, reusing the app's existing Equipment search (the same live SAP Equipment list used on Notifications and Work Orders).

## What you will see
1. A search button next to the **Measuring point** box on the Initial screen. Typing a point yourself still works as today.
2. Clicking it opens a **Restrict Value Range** popup with:
   - **Equipment**: a box plus the existing Equipment search button (live SAP list, same design as elsewhere).
   - **Description**: filled from the picked equipment's SAP text (read-only).
   - **MeasPosition**: an optional box.
   - Confirm / Cancel buttons.
3. Confirming shows a **Measurement position** results list with the columns Measurement position, Description of measuring point, Cat, MeasPoint, and an "N entries found" count.
   - For now the list stays empty and says the Equipment Fetch connection is not set up yet. No made-up rows.
4. When rows exist later, clicking one puts its MeasPoint into the Measuring point box and runs the existing point lookup, just like typing it.

## Not changed
- The Default values (MeasTime, Read by), the General Data step, Save, and all current SAP requests and checks.

## Technical details
- New `src/components/measuring/MeasuringPointF4Dialog.tsx` (Dialog + table; shadcn, semantic tokens). It reuses `SapF4PickerButton field="equnr"` for Equipment and keeps the F4 option list so it can show the Description.
- It takes an optional `fetchPositions(equipment, position)` prop that returns `{ position, description, category, point }[]`; for now it is not passed, so the empty "not connected" state shows. The Equipment Fetch API will plug in here later.
- `CreateMeasuringDocument.tsx`: replace the decorative Search icon with a button that opens the dialog; `onSelect(point)` sets `init.point` and calls the existing `loadPoint`.
