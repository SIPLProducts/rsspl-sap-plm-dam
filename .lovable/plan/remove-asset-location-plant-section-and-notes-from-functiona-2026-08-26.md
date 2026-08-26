# Remove Asset Location, Plant Section, and Notes from Functional Location Screen

Remove three fields from the Create/Change Functional Location form UI while keeping the existing SAP API integration unchanged.

## What will change

1. **Form UI (`src/pages/CreateFunctionalLocation.tsx`)**
   - Remove the **Asset Location (STORT)** input field.
   - Remove the **Plant Section (BEBER)** input field.
   - Remove the **Notes** textarea field.
   - Remove the associated React state hooks (`storageLocation`, `plantSection`).
   - Remove mapping of these fields in `applyLocationToForm` when loading an existing location for edit.

2. **Payload compatibility**
   - Keep `STORT` and `BEBER` keys in the create and edit SAP payloads so the API contract stays the same.
   - Send empty strings for these fields, matching the now-removed UI inputs.

## What will NOT change

- SAP API Settings field-mapping tables in `src/pages/SapIntegration.tsx`.
- Type definitions in `src/types/sap.ts`.
- Payload normalizers in `src/lib/sapFunctionalLocationCreate.ts` and `src/lib/sapFunctionalLocationChange.ts`.
- The Functional Locations list/table screen.
- Any other screens, APIs, or functionality.
