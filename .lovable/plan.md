# Standardize Description Field on Functional Location Screen

Change the Description (KTX01) field on the Create/Change Functional Location form so it matches the size, alignment, and styling of the other single-column input fields.

## What will change

1. **Form UI (`src/pages/CreateFunctionalLocation.tsx`)**
   - Replace the `Textarea` for Description with a standard `Input`.
   - Remove the `sm:col-span-2 lg:col-span-2` classes so Description occupies one column like all other fields.
   - Keep the existing label text "Description (KTX01)" and placeholder text "Description of technical object".
   - Preserve the `description` state hook and its `onChange` binding.

2. **Validation and behaviour**
   - Description remains a required field alongside Location ID.
   - No changes to the create/edit SAP payloads.

## What will NOT change

- SAP API Settings field-mapping tables.
- Payload normalizers in `src/lib/sapFunctionalLocationCreate.ts` and `src/lib/sapFunctionalLocationChange.ts`.
- Any other fields on the form.
- Any other screens or APIs.
