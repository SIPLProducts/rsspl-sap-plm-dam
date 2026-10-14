# Work Center Enter lookup on the Work Order screen

When you type a Work Center (Mn.wk.ctr) and press Enter, the app calls your saved "Control Key Get In Work Order" API and fills the Control Key with what SAP returns. It works like the Equipment lookup you already have.

## What you will see
- Type a Work Center in the HeaderData tab (Person responsible / First operation) and press Enter.
- A small loading sign shows; then **Ctrl key** (Control Key, STEUS) fills in from SAP.
- Operation rows in the Operations tab that have a blank Control Key get the same value. Rows you already filled are left alone.
- If SAP returns nothing or an error, a short message shows under the box and nothing else changes.
- Pressing Enter does not save the order. Fields you edit while it is loading are kept.
- After the Equipment lookup fills in the Work Center, you can press Enter in that box to get the Control Key too.

## Unchanged
Equipment lookup, Save, Create and Change requests, the Work Orders list, and every other field stay the same. Nothing is hardcoded. The Work Center you type is the only value sent.

## Technical details
- New `src/lib/sapWorkOrderControlKeyFetch.ts`, mirroring `sapWorkOrderEquipmentFetch.ts`:
  - `selectWorkOrderControlKeyConfig`: Active + POST + name matches /control\s*key/ and /work\s*order/ + matching system, with errors when none are found or there are duplicates. It never picks the Equipment, Create, Change or GET detail configs.
  - `buildWorkOrderControlKeyPayload`: clones `buildRequestBody(config)` and overwrites only `KEY.ARBPL`, matching case-insensitively and keeping the rest of the template. It rejects blank input or a template with no KEY.ARBPL.
  - `normalizeWorkOrderControlKeyResponse`: accepts arrays and `d/results/data` envelopes, rejects SAP error rows, and returns only fields that are present (STEUS).
  - `fetchWorkOrderControlKey(arbpl)` sends the request through the existing proxy transport (`callSapViaProxy`).
- `CreateWorkOrder.tsx`: Enter on ARBPL/VAPLZ (Main Work Center) inputs runs the lookup with its own sequence and pending guards and the same `fieldVersions` edit protection. STEUS fills the header control-key slot: configured fields through `updateConfiguredValue`, otherwise the screen draft. Blank STEUS cells in operation rows are filled through the existing row state, and the configured row shape is unchanged.
- Tests: payload overlay, casing preserved, response normalization, error rejection, config isolation, a single call on double Enter, and preserved edits made during loading. Then a browser check with a mocked response at 1280 and 390 widths.
- Update roadmap and the AGENTS.md rule for Work Order lookups (merged with the Equipment rule to stay within budget).
