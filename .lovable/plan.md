# Cancel Business Completion button on Work Order screens

## Confirmed scope
- The existing **Business Completion** button stays exactly as it is — connected to your API and working on both screens. Nothing about it changes.
- Add a new **Cancel Business Completion** button beside it, matching the SAP "Cancel business completion" menu item from your screenshot.
- **Presentation-only for now**: no SAP API is connected and no request is sent. You will provide the Cancel Business Completion API later; only then will it be wired up (same flow as Release, Technical Completion and Business Completion).
- No existing functionality, API integrations, payloads, or UI behavior change.

## Changes

### 1. Work Orders list (Display)
- Add a **Cancel Business Completion** button next to Business Completion in the Selected Work Order toolbar.
- Disabled with the tooltip "SAP action is not connected". No confirmation dialog, no SAP call, no synthetic results.

### 2. Edit screen (Change Work Order)
- Add a **Cancel Business Completion** button in the header beside Business Completion, styled like the existing header buttons.
- Disabled with the same "SAP action is not connected" tooltip. No request is sent and no state changes.

### 3. Tests and housekeeping
- Extend the toolbar tests: Cancel Business Completion button present and disabled on both screens, clicking it triggers nothing and the toolbar/selection state is unchanged.
- Update `roadmap.md` with the task and mark it complete.

## Technical details
- Changes stay in `src/pages/WorkOrders.tsx`, `src/pages/CreateWorkOrder.tsx` (header area only) and `src/test/WorkOrderReleaseToolbar.test.tsx`; no SAP lib, config, or payload code is touched.
- Per project rules, unconnected actions remain presentation-only — the button must not fabricate results or imply success.
- Reuse existing button variants and icons (e.g. XCircle); no new global styles.

## Verification
- Run the full vitest suite; check the build log.
- Browser-check both screens: button visible beside Business Completion, disabled with tooltip, no requests fired.
