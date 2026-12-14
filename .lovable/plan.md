# Work Order Display Category popup response fields

Show the nine highlighted SAP response values in the Work Order Display Component Category popup. Values will come only from the selected component row in the existing Work Order Display response. The Component table remains unchanged.

## Popup changes

Retain the existing popup bindings and complete the highlighted response-field coverage for:

| API response key | Display field |
| --- | --- |
| `EKGRP` | Purchasing Group |
| `GL_ACCOUNT` | Cost Element |
| `PRICE` | Price |
| `CURRENCY` | Currency |
| `PRICE_UNIT` | Price Unit |
| `MATL_GROUP` | Material Group |
| `PURCH_ORG` | Purchasing Organization |
| `PREQ_NAME` | Requisitioner |
| `TRACKINGNO` | Tracking Number |

Eight fields already have popup bindings; add the missing `PRICE_UNIT` binding to the Price Unit box. Blank SAP values remain blank, numeric zero remains visible, and no sample or fallback display values will be invented.

## Technical details

- Leave the Component table derivation and rendering in `src/pages/CreateWorkOrder.tsx` unchanged.
- Reuse the popup's existing case-insensitive, first-nonblank response reader and current labels.
- Extend `PEINH` aliases in `src/components/work-orders/OperationExternalDialog.tsx` with `PRICE_UNIT`; retain all existing aliases and first-nonblank behavior.
- Do not add an API call or alter the Display request, response normalization, Component Fetch behavior, SAP configurations, Create/Change payloads, action flags, or write mappings.

## Verification

- Add focused tests using the supplied values: `GL_ACCOUNT=0400003195`, `PRICE=74`, `CURRENCY=INR`, `PRICE_UNIT=1`, and `MATL_GROUP=ELEC_FABR`, plus coverage for the remaining four keys and blank/zero handling.
- Run the related Work Order Display and popup tests.
- Open Work Order Display in the browser with a controlled SAP reply, confirm all nine values in the Category popup, confirm the Component table is unchanged, and verify the existing Display GET body is unchanged.
- Check the preview build log for errors.
