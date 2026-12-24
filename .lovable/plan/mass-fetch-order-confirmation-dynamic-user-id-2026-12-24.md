# Mass Fetch Order Confirmation: dynamic user ID

## Goal
Add top-level `ZUSER_ID` to the Mass Fetch request shown in your screenshot, using the currently signed-in SAP user's ID without hardcoding.

## Confirmed current behavior
- The screenshot uses `ACTION: MASS_FETCH`, `ORDER`, and a blank `ZUSER_ID`.
- The Mass Fetch builder currently overlays the selected order onto the saved template without populating the current user.
- Order Confirmation uses the shared Mass Fetch sender. Display and Cancel also use it when their dedicated display APIs are unavailable.
- API Settings currently sends action-based confirmation requests through the generic sender.

## Changes
1. Populate `ZUSER_ID` from the existing SAP session in the Mass Fetch builder and shared submission path. Replace blank, stale, or differently cased user-ID entries with the canonical key; retain `ACTION`, the selected `ORDER`, and other configured fields.
2. Apply the same identity rule to Mass Fetch in API Settings Send Request, identifying the action/configuration rather than relying solely on its name. Preserve the typed request's other fields.
3. Resolve identity at submission time. If no valid SAP user is available, stop before sending and show a SAP sign-in message; never use the SAP connection username as a fallback.
4. Cover every screen using the shared Mass Fetch sender, including Display/Cancel fallback reads. Leave dedicated Display/Cancel APIs, single Create, Mass Create, Mass Cancel, response mapping, selection, validations and connection/token behavior unchanged. Do not introduce an editable user-ID field.

## Verification
- Test current-user mapping, stale-value replacement, changed sessions, missing/invalid users, preserved template fields and unchanged response parsing.
- Check API Settings and Order Confirmation with controlled requests; verify fallback reads share the same rule and unrelated action payloads remain unchanged.
- Run focused regression tests and check application validation. Do not create or cancel real SAP confirmations during testing.

## Technical details
Use `getSapSession()` with the existing Mass Fetch builder/sender in `sapOrderConfirmation.ts`, and add an isolated Mass Fetch dispatch in API Settings. Preserve legacy Mass Fetch configurations selected by the existing helper without changing configuration selection.

## Completion boundary
No database changes or QAS queries are needed. Live SAP acceptance, publishing and QAS deployment remain separate from controlled verification.
