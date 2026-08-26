# Equipment Category as manual text entry

Make Equipment Category (EQTYP) a free-text input on the Create/Change Equipment screen instead of the fixed M/E/I dropdown.

## Changes

- `src/pages/CreateEquipment.tsx`: replace the `Select` block for "Equipment Category (EQTYP)" with a plain `Input` (placeholder "Equipment Category"), bound to the same `form.category` state via `update('category', ...)`.
- Drop the default `'M'` fallback so the field starts empty for new equipment; edit mode still fills from SAP `EQTYP`.
- Remove the shadcn `Select` imports if no other field on the screen uses them.

## Not changed

Create (POST) and Change (PUT) payload builders keep sending `EQTYP: form.category` exactly as today, so the SAP contract is untouched.
