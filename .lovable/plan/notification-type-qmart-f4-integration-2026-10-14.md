# Notification Type (QMART) F4 Integration

## Goal
Add an F4 value picker to the Notification Type (QMART) field on the Notification Create/Edit screen, fed by the existing F4 API (`qmart` list of code/text pairs). Selecting a value applies it to the field immediately — no Enter key needed.

## Changes

### `src/pages/CreateNotification.tsx`
- Add `notifTypeOptions` state (options, loading, error, picker-open), mirroring the existing Equipment/Functional Location F4 pattern.
- Add `loadNotifTypeOptions()` calling the existing `fetchFunctionalLocationF4Options('qmart')`; load it alongside the other F4 option loads on mount.
- Replace the plain Notification Type input with the same layout used by Equipment/Functional Location:
  - Text input (manual entry still allowed, unchanged behavior)
  - F4 picker button opening a searchable list showing `code - text` (e.g. `M2 - Breakdown Report`)
  - On select: set `notifType` to the chosen code immediately and close the picker — no Enter required
  - Show the selected type's description text below the field when available
  - Loading indicator and error message with Retry button, matching the other pickers
- No changes to payload building, validation, save flow, or any other field.

### Library
- `src/lib/sapFunctionalLocationF4.ts` already normalizes `code`/`text` keys case-insensitively and supports a field parameter — the uploaded `qmart` response shape (`{"qmart": [{"code": "...", "text": "..."}]}`) is handled with no changes.

## Tests
- Add/extend tests covering: `qmart` options normalize from the uploaded response shape, selection sets the type code immediately, manual typing still works, and Create/Change payloads are unchanged.

## Verification
- Run test suite and build.
- Controlled browser check (sample data only, no live SAP writes): picker opens with code/text list, selection fills the field instantly, save payload keeps the selected QMART code.

## Out of scope
- No changes to other fields, tabs, API configs, or business logic.
