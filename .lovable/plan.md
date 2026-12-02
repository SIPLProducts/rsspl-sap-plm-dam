# Calculation Key dropdown: screen only

## What changes
- The Calculation Key dropdown (0–3) on the Operations tab in Create and Change stays exactly as it looks now.
- Picking an option only changes what you see on screen. It is never written into the request sent to SAP, even if a Work Order setting in API Settings has a Calculation Key field.
- The request to SAP stays exactly as it is today. In Change, the box still shows SAP's existing value. Display stays read-only.

## Technical details
- `CreateWorkOrder.tsx` operations cell: drop the bound-field `INDET` branch (which called `updateOperation`/`updateConfiguredValue`). The `INDET` column always renders the draft-only select stored in `uiFields`, whether or not a configured field exists. It uses the configured/live value as the fallback display value.
- `uiFields` drafts are already excluded from writes, so no payload code changes.
