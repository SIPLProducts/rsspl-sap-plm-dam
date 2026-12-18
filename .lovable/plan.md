# Manual-only Notification Item Text

## Requested behavior
Item Text stays blank for a newly added item until the user types. Selecting an Object Part group or code must update Object Part Description, not fill, replace, or clear Item Text.

## Minimal change
- In `src/pages/CreateNotification.tsx`, remove only the Object Part selection logic that copies or clears code descriptions into `FETXT`.
- Keep the existing text input and manual edit binding unchanged. Preserve manually typed values and explicit clears across subsequent group/code selections.
- Preserve existing loaded Item Text in Change and Display; do not blank SAP-returned text. Display and completed notifications stay locked.
- Keep Object Part lookup, dependent code selection, description population/clearing, Item Text sizing, and all other fields unchanged.
- Remove the now-unused `f4CodeText` import from this page only; keep the shared helper unchanged.

## API scope
Keep `FETXT` as the existing Item Text key. Do not alter Create or Change payload builders, configured templates, validation, endpoints, transport, or database structures. This change controls only whether Object Part selections overwrite Item Text.

## Checks
- Add focused tests beside the existing Notification mode/Object Part tests: a new item starts blank, code selection leaves it blank, manual text survives group/code changes, and clearing it remains blank after further selections.
- Include manual text equal to a code description, ensuring it is still preserved rather than mistaken for an automatic value.
- Verify Object Part Description still populates and clears independently, and existing Item Text loading/Display locking remain intact.
- Run relevant tests and the platform build check.
- Verify manual entry and selection changes in the browser at desktop/mobile widths with mocked SAP replies. Check existing Create `FETXT` payload preservation without live SAP writes.

## Delivery
Report the targeted change and check results. Do not publish or deploy to QAS or Production without approval.
