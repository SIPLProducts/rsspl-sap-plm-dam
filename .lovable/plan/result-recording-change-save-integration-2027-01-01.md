# Result Recording Change Save integration

## Scope
Add Save to Result Recording Change using the supplied POST contract. Preserve its current Get Details integration, layout, SAP editing restrictions, and all other screens. Submit and characteristic unlock are outside this request.

## Current behavior
- Change already fetches the entered lot through the Result Recording Change endpoint using `{"GET":{"INSPLOT":...}}` and displays fetch outcomes with SweetAlert.
- Measured Value edits currently stay inside the Change-only characteristics view and are temporary. There is no Save action on this page.
- The lot's `EDITABLE=X` and each characteristic's `LOCKED` flag control editing. The fetch retains `INSPOPER`, characteristic numbers and unit/result identities.
- The existing Create Save builder includes additional fields and does not match the new Change contract; leave it untouched.

## Implementation
1. Add an isolated Change Save helper using existing SAP settings and middleware. Prefer the active selected-environment POST configuration at `/dam_cal/results_change/rrc` whose template contains top-level `RESVAL`; reject inactive, ambiguous or wrong-environment Save configurations. When no separate Save configuration exists, reuse the matching active Change fetch connection solely as a connection, replacing its GET body with the exact Save body. Preserve global SAP host/client/credential inheritance and the existing CSRF flow; do not hardcode the supplied host or any example data.
2. Make Change-only drafts available to the page, keyed by characteristic/result identities rather than array positions. Retain edits when Split is closed and reopened, without mutating loaded response data. Clear drafts when the selected lot, environment or loaded baseline changes.
3. Add a Save action in the existing page style. Enable it only for a successfully loaded current lot with `EDITABLE=X` and permitted changed Measured Values. Require a loaded operation and valid unique characteristic/result identities. Keep locked characteristics read-only and out of the write. Reject an edited blank value explicitly rather than silently skipping it; retain current precision and do not add tolerance-based rejection or invented limits.
4. Send only changed, unlocked measurements in this exact shape:
   ```json
   {
     "INSPLOT": "<loaded inspection lot>",
     "INSPOPER": "<loaded operation>",
     "RESVAL": [
       {
         "INSPCHAR": "<characteristic number, four-digit numeric identity>",
         "RES_NO": "<result number, four-digit numeric identity>",
         "ORIGINAL_INPUT": "<current measured value>",
         "RES_VALUE": "<same current measured value>"
       }
     ]
   }
   ```
   Do not add GET/SAVE wrappers, valuation, remarks, unit metadata, ACTION or sample values. Preserve loaded lot/operation strings and entered value precision.
5. Treat Save as confirmed only when the transport succeeds and the API returns `STATUS_CODE=200`. Show the actual `INFO` success/error text in a plain-text SweetAlert; use existing message aliases or a clear fallback only when absent. HTTP 200 alone and the blank `RESPONSE` object are not evidence of saved measurements. Never populate the page from that blank object.
6. Serialize Save with a synchronous duplicate-click guard and mutation state; block competing fetch/edit actions while saving and make exactly one write attempt, with no automatic retries. Preserve drafts on errors or uncertain outcomes. Ignore late UI updates for a different lot/environment or an unmounted screen. On confirmed Save, refresh the same lot once using the existing fetch, separating any refresh failure from the successful Save message and never replaying the write.
7. Replace the fetch-only notice with accurate Save availability and the remaining Submit/unlock limitation. Keep one SweetAlert per operation; the automatic post-Save refresh must not produce a second fetch-success popup.

## Technical details
- Change only `sapCalibrationRecordingChange.ts`, `CalibrationResultsRecordingChange.tsx`, `CalibrationChangeCharacteristics.tsx`, and their focused tests.
- Use the existing transport and a Change-only payload builder/response parser. Do not modify shared Create/Usage Decision builders or transport behavior.
- Use a mutation for Save and refresh only the relevant Change detail query, with identity guards around callbacks.

## Verification
- Test the supplied two-row payload with dynamic loaded identities and current edits, exact keys and string precision.
- Test locked/non-editable lots, missing operation, duplicate identities, blank edited values, no changes, and preservation of unchanged metadata.
- Test STATUS_CODE=200 with INFO and a blank RESPONSE, API business errors, HTTP errors, malformed/missing status, and lost replies; confirm no automatic write replay.
- Test duplicate clicks, edits across Split toggles, lot/environment changes, successful refresh and failed refresh without duplicate success alerts.
- Run focused Change and existing calibration regression tests, then check Save, fetch and SweetAlert behavior with controlled SAP responses in Light/Glass at desktop and phone widths. Read the current build check. Live SAP writes and QAS deployment are not part of these checks.
