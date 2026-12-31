# Usage Decision Change

## Scope
- Add **Usage Decision Change** to the Calibration sidebar between **Usage Decision Create** and **Usage Decision Display**.
- Add a dedicated screen at `/calibration/usage-decision-change`.
- Leave Usage Decision Create, Usage Decision Display, Results Recording, other screens, existing API configurations, payload mappings, validations, and permission logic unchanged.
- Use no hardcoded inspection lots, UD codes, descriptions, dates, or other SAP data.

## Screen behavior
- Reproduce the existing Usage Decision Display layout: Back to Calibration, Plant/From Date/To Date filters, Get Details, Filter Order, the inspection-lot table with its Action column, the Usage Decision Details grid, and the on-demand Result Recording View.
- Reuse the Display LIST and DETAIL reads for inspection lots and saved decision values. Keep the Plant requirement, DD-MM-YYYY filter entry, SAP date conversion, matching-lot checks, environment handling, and late-response protection.
- Make **UD Code** the only editable field in Usage Decision Details. Use a dropdown populated from the selected lot's SAP `UD_CODES` through the existing Usage Decision detail read; do not invent codes or labels. Preserve the current SAP code as a fallback option when it is absent from the returned list, matching the existing Create behavior.
- Keep **Completion Date** read-only and populated from the saved Display value `UD_MADE_DATE`, displayed as DD-MM-YYYY. Do not substitute today's `COMPLETION_DATE` or make the field editable.
- Keep Inspection Lot, Order No, Equipment No, Equipment Description, Plant, and Valuation read-only. Do not add Usage Decision Completed.
- Keep Result Recording View and its Split units read-only and on demand, using the existing Display characteristics read; add no result-recording writes.
- Show only **UD Submit**, with no separate Save button. Reuse `submitUsageDecisionWithSave` so SAP receives the existing SAVE body (`INSPLOT`, selected `UD_CODE`, saved `COMPLETION_DATE`) and then SUBMIT only after a successful SAVE. Preserve STATUS_CODE 200 checks, SAP messages, and the no-UD-Code validation; add no payload keys, retries, or new write endpoint.
- Disable editing/submission while the selected lot is unavailable, details are loading, or a write is in progress. Clear the selected decision when filters change and ignore stale replies.

## Technical details
- Create `src/pages/CalibrationUsageDecisionChange.tsx` as an isolated page using the existing calibration display primitives and data helpers; do not refactor or alter the Display page.
- Register a lazy `CalibrationUsageDecisionChange` route in `src/App.tsx`.
- Insert the new `Pencil`-icon child in `calibrationChildren` in `src/components/layout/AppSidebar.tsx`, with an exact match for `/calibration/usage-decision-change`.
- Reuse `fetchUsageDisplayLots`, `fetchUsageDisplayDetail`, `fetchUsageDecisionDetail`, `fetchRecordingDisplayCharacteristics`, `submitUsageDecisionWithSave`, `CalibrationPlantInput`, `CalibrationRecordingDate`, `CalibrationDisplayCharacteristics`, and `CalibrationRecordingActions`.
- The existing sidebar-derived role screen list will include the new child automatically; do not change role-checking code.
- No database migration, edge-function change, new API configuration, or QAS deployment is included.

## Verification
- Add sidebar/route tests proving the new item sits between Create and Display, has the correct URL and active match, and leaves existing Calibration entries unchanged.
- Add focused Change-screen tests with mocked SAP replies covering: Display LIST/DETAIL payloads, live UD code options, UD Code as the only editable detail, read-only saved Completion Date, read-only Result Recording View/Split, and UD Submit's SAVE-then-SUBMIT sequence including SAVE failure stopping SUBMIT.
- Run the focused new tests plus existing Calibration display/write/sidebar tests.
- Check the running app with mocked SAP responses: sidebar order and navigation, lot selection, UD Code editing, read-only Completion Date, Result Recording View, submit behavior, and no console errors. Do not make a live SAP write.
- Run the production build and confirm the existing Display and Create screens still render unchanged.
