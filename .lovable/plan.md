# Technical Completion button on Work Order screens

## Confirmed scope
- **Presentation-only for now**: no SAP API is connected and no request is sent. You will provide the Technical Completion (TECO) API later; only then will it be wired up.
- Placed **beside the Release button on both screens**: in the Selected Work Order panel on the Work Orders list, and in the Change Work Order header beside Release/Save/Cancel — matching the SAP "Complete (technically)" toolbar position from your screenshot.
- No existing functionality, API integrations, payloads, or business logic change.

## Changes

### 1. Work Orders list (Display)
- Add a **Technical Completion** button next to Release in the Selected Work Order toolbar.
- Disabled with the tooltip "SAP action is not connected". No confirmation dialog, no SAP call, no synthetic results.

### 2. Edit screen (Change Work Order)
- Add a **Technical Completion** button in the header beside Release, styled like the existing header buttons.
- Disabled with the same "SAP action is not connected" tooltip. No request is sent and no state changes.

### 3. Tests and housekeeping
- Extend the existing toolbar test: Technical Completion button present and disabled on both screens, clicking it triggers nothing.
- Update `roadmap.md`.

## Technical details
- Changes stay in `src/pages/WorkOrders.tsx`, `src/pages/CreateWorkOrder.tsx` (header only) and the test file; no SAP lib, config, or payload code is touched.
- Reuse existing button variants and icons (e.g. CheckCircle); no new global styles.

## Verification
- Run the full vitest suite; check the build log.
- Browser-check both screens: buttons visible beside Release, disabled with tooltip, no requests fired.
