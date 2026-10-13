# Functional Location F4 picker on the Notification screen

Mirror the Equipment F4 picker (just delivered) for the Functional Location field, using the same existing F4 API and helper.

## Changes

**`src/lib/sapFunctionalLocationF4.ts`** — no changes needed; `fetchFunctionalLocationF4Options('tplnr')` already parses code + text from the existing F4 API for any field key.

**`src/pages/CreateNotification.tsx`** (Functional Location field only):
1. Add state mirroring the equipment picker: `funcLocationOptions`, `funcLocationOptionsLoading`, `funcLocationOptionsError`, `funcLocationPickerOpen`.
2. Add a loader that calls `fetchFunctionalLocationF4Options('tplnr')` (the same active F4 API already used for Equipment/Plant pickers), with a Retry path on failure — same pattern as the equipment loader.
3. Functional Location field UI: keep the existing text input, add the same search popover button next to it listing options as **code + description**; below the field show the selected location's description (read-only text), loading note, and error + Retry — identical layout to Equipment.
4. On selection: set the Functional Location value, then run the existing technical-object fetch (`handleTechnicalObjectFetch('functionalLocation')`) so related details auto-fill exactly as they do today when a value is entered manually. Enter key / manual typing behavior stays unchanged.
5. The saved payload keeps sending only the Functional Location code (`TPLNR`); the description is display-only. Create and Edit screens share this form, so both get the picker.

## Tests
- Unit tests for the new wiring (options load, selection sets value + description, technical-object fetch triggered, error/Retry path), reusing the existing test setup.
- Controlled browser check with sample F4 data (no live SAP writes): open Notification, pick a Functional Location, confirm code + description show and related fields fill; confirm Create/Edit payloads unchanged apart from the chosen value.

## Out of scope
- No changes to the F4 API configuration, other fields, tabs, or any write contracts.
