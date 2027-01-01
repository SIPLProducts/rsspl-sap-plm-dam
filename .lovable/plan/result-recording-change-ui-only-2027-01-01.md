# Result Recording Change — UI only

## Scope
Add a separate Result Recording Change screen between Result Recording Create and Result Recording Display in the Calibration sidebar. Follow the existing Display layout and design. Only Measured Value will be editable.

This phase does not save or submit changes to SAP. Existing screens, API contracts and validations remain unchanged.

## Implementation order
1. Add the new page and sidebar entry with a pencil icon, an exact active-page match and the existing access checks. Keep all other navigation entries unchanged.
2. Reproduce Display’s filter row, Plant F4, integrated date fields, Get Details action, order filter, inspection-lot table and Characteristics section. Reuse the existing Display LIST/GET reads and loading, error and empty states; add no sample records or new endpoints.
3. Add an isolated Change-only characteristic table matching Display’s six-column expanded Split layout. Keep one characteristic expanded at a time, with Split and Close actions using already loaded units.
4. Make Measured Value editable in temporary page state. Keep Original Value, Valuation, inspection-unit numbers, descriptions and characteristic metadata read-only. Preserve the full loaded precision rather than rounding the editable value. Do not mutate fetched records or recompute SAP valuation codes.
5. Show a short notice that edits are not saved to SAP. Do not add an active Save/Submit action or show success feedback. Reset drafts when switching lots, loading new results or changing SAP environment; prevent late responses from applying to the wrong lot.
6. Check sidebar order, navigation, live-read handling and edit isolation. Verify the new layout at desktop and phone widths in light and Glass themes, and confirm Create and Display retain their existing behavior.

## Technical details
- New lazy page: `src/pages/CalibrationResultsRecordingChange.tsx`.
- New path: `/calibration/results-recording-change`, registered in `src/App.tsx`.
- Add only the new entry to `src/components/layout/AppSidebar.tsx`.
- Reuse `fetchRecordingDisplayLots` and `fetchRecordingDisplayCharacteristics` unchanged, with separate Change query keys including the selected lot, request and SAP environment.
- Keep Change-only editing in an isolated table or workspace; do not modify the existing Display or Create renderers.
- Keep filter/search state in URL parameters and temporary measured-value drafts keyed to the loaded lot, characteristic and unit.
- Add focused tests for edit-only-Measured-Value, preserving source values and precision, clearing drafts across lot changes, and issuing no writes. Use controlled browser responses for UI checks without live SAP updates.
- No database, function, API Settings or deployment changes.

## Acceptance criteria
- Sidebar order is Result Recording Create → Result Recording Change → Result Recording Display.
- Change matches Display’s layout, with only Measured Value editable among returned result fields.
- Existing reads and filter validations are reused without changes.
- Edits remain temporary and no SAP write request is sent.
- Other screens remain unchanged.
