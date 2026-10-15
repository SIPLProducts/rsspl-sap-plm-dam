# Business Completion button on Work Order screens

## Confirmed scope
- **Presentation-only for now**: no SAP API is connected and no request is sent. You will provide the Business Completion API later; only then will it be wired up (same flow as Release and Technical Completion).
- Placed **beside Technical Completion on both screens**: in the Selected Work Order panel on the Work Orders list, and in the Change Work Order header beside Release/Save/Cancel — matching the SAP "Complete (business)" toolbar position from your screenshot.
- No existing functionality, API integrations, payloads, or UI behavior change. Buttons stay disabled until the API is provided.

## Changes

### 1. Work Orders list (Display)
- Add a **Business Completion** button next to Technical Completion in the Selected Work Order toolbar.
- Disabled with the tooltip "SAP action is not connected". No confirmation dialog, no SAP call, no synthetic results.

### 2. Edit screen (Change Work Order)
- Add a **Business Completion** button in the header beside Technical Completion, styled like the existing header buttons.
- Disabled with the same "SAP action is not connected" tooltip. No request is sent and no state changes.

### 3. Tests and housekeeping
- Extend the toolbar tests: Business Completion button present and disabled on both screens, clicking it triggers nothing and the toolbar/selection state is unchanged.
- Update `roadmap.md` with the task and mark it complete.

## Technical details
- Changes stay in `src/pages/WorkOrders.tsx`, `src/pages/CreateWorkOrder.tsx` (header area only) and `src/test/WorkOrderReleaseToolbar.test.tsx`; no SAP lib, config, or payload code is touched.
- Per project rules, unconnected actions remain presentation-only — the button must not fabricate results or imply success.
- Reuse existing button variants and icons (e.g. CheckCircle2); no new global styles.

## Verification
- Run the full vitest suite; check the build log.
- Browser-check both screens: button visible beside Technical Completion, disabled with tooltip, no requests fired.
