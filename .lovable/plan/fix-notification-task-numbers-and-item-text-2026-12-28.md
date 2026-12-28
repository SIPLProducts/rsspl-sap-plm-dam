# Fix Notification task numbers and Item Text

## Scope
Correct the three fields in Notification Create and Change, and check their read-only display. Keep the existing layout, validations, SAP connections, other fields and actions unchanged.

## Confirmed findings
- Both Save paths currently fill blank `TASK_SORT_NO` values sequentially. The screen separately displays Item Sort Number as 1, 2, 3… and Task Sort Number as 1, without putting those defaults into the new task rows. This leaves new task item numbers blank and assigns the sequence to the wrong field.
- The Change projection excludes `FETXT`, even though the screen stores the manually entered Item Text there. Change's sender overlays the projected request onto the template again, so the final request must be checked, not just the intermediate result.
- Create already projects `FETXT`, but its template overlay replaces the complete Items collection before projection. The reported Create text loss still needs reproduction through the screen and final sender; it is not yet confirmed to have the same cause as Change.
- Item Text (`FETXT`) and the Object Part description (`ITEM_CODE_TEXT`) are separate values. This fix concerns the manually entered Item Text shown in the screenshots, not automatic code descriptions.

## Implementation order
1. **Reproduce both final requests.** Use controlled SAP replies and the current request shapes. Add four items with distinct manually entered texts and four tasks. Capture Save requests for Create and Change without writing to live SAP. Trace where Create loses text, including template overlays and the latest form values.
2. **Prepare new task numbers correctly.** Share a focused preparation helper between Create and Change. Fill blank Item Sort Number on populated new task rows in sequence; default their blank Task Sort Number to 1. Send those values as `0001`, `0002`, `0003`… and `0001` respectively. Preserve existing SAP item/task pairs, including nondefault or zero values, rather than renumbering saved records or silently changing their links. Keep wholly blank template rows blank.
3. **Keep both task columns visible and read-only.** Ensure the Item Sort Number column appears before Task Sort Number even when an older template lacks a column. Retain the existing display rule of consecutive item numbers and Task Sort Number 1. Do not turn display indexes into identifiers for saved task actions.
4. **Preserve manual Item Text through Save.** Carry each row's current `FETXT`, including an explicit clear, through Create and Change overlays, projections and final sending. Add `FETXT` to the Change item contract for this authorized correction. Prevent template samples, stale case variants or another item's text from replacing it. Fix the reproduced Create loss at its actual source. Keep Object Part descriptions and all other item mappings separate.
5. **Verify the complete flows.** Update focused tests and check the running screens with controlled responses, then check build results. Report any live-SAP verification that remains unperformed.

## Verification
- Four newly populated tasks send Item Sort Number `0001` through `0004`, each with Task Sort Number `0001`, in both modes.
- Existing saved task pairs stay unchanged; new tasks added beside them receive noncolliding defaults. Removing a row preserves saved identities and the existing UI numbering rule.
- Each of four different Item Text values reaches its own final outgoing item row in both modes; editing one does not alter the others.
- Clearing Item Text sends an empty value, never a template sample or a fallback from another item.
- Cover mixed-case keys, older templates missing the relevant keys, and the Change sender's second overlay.
- Task selection, Release and Complete still use verified saved item/task pairs and remain blocked for unsaved edits. If an affected refresh reorders tasks, reconcile selection by the existing combined saved key or clear it rather than selecting a different task by row index.
- Check Create, Change and Display at desktop and the reported preview width, with numbering fields remaining non-editable and Display remaining read-only.

## Technical scope and safeguards
- Limit changes to the Notification form, sort-number preparation, relevant Create/Change request mappings and focused tests.
- Do not rewrite SAP configuration rows, alter endpoints, change Causes or Activities, change header Save verification, add retries, or deploy to QAS.
- Inspect final outgoing requests in tests; do not claim SAP stored the corrected values without a verified live readback.
