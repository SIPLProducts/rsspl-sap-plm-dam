# Notification Revision: add the existing SAP F4 search

## What changes
- A search button appears beside the **Revision** box on Create and Change Notification (same button already used on Work Order Revision).
- Clicking it shows the live `revnr` list from the existing Work Order F4 API, e.g. "00000001 – Revision Nr. 1", "PM2026 – revision test for pm". No built-in values.
- Picking a row fills the Revision box with its value (e.g. `PM2026`); typing by hand still works. Hidden on Display / read-only.
- The chosen value goes to SAP exactly as today (`REVISION` from the shown box). Nothing else changes.

## Technical details
- Reuse `SapF4PickerButton field="revnr"` (shared, cached `fetchWorkOrderF4Options`); no new API config or fetch.
- `src/components/shared/NotificationWorkspace.tsx`: wrap the local Revision input (and a configured Revision field box, if the template supplies one) with the picker, calling the existing change handler; only when editable.
- No changes to `resolveCreateRevision`, payload builders, or Work Order screens.
