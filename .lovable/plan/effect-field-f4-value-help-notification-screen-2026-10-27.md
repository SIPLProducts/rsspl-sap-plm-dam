# Effect field F4 value help (Notification screen)

## What changes
- The **Effect** field on Create and Edit Notification becomes a searchable dropdown, filled from the `effect` list returned by the existing "F4s for Functional location" API card (`/dam/f4_help/f4help`).
- Each option shows "code - text" (e.g. "1 - No effect on Production", "2 - Effect on Production"); selecting one stores only the code (e.g. `1`) in EFFECT.
- Loading / error text under the field, same as Planning Plant. If loading fails, the field still works as before (manual entry not blocked).
- A saved Effect value not in the list is still shown (kept as an option) in Edit, so nothing is lost.
- Display mode stays read-only, showing the code with its text.

## What stays the same
- Create and Change payloads: EFFECT is sent exactly as today (the code only), from the configured templates.
- No new API card; no other fields, lookups, or actions touched.

## Technical details
- Reuse `fetchFunctionalLocationF4Options('effect')` (already reads `code`/`text` items case-insensitively) in `CreateNotification.tsx` with `effectOptions` / loading / error state, mirroring planning plant.
- Render EFFECT via the existing searchable F4 select used for Planning Plant; preserve current value when absent from options.
- Add a test: normalizer returns `{value:'1', text:'No effect on Production'}` and `{value:'2', ...}` from the given response; payload EFFECT equals selected code.
