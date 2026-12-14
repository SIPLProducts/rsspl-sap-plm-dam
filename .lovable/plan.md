# Work Order Display component response fields

Show the nine highlighted SAP response values in every related, available Work Order Display location: the Component table and its read-only Category popup. Values will come only from the selected component row in the existing Work Order Display response.

## Display changes

Add Display-only Component table columns, using the existing horizontal scrolling and read-only presentation, for:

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

In the Category popup, retain the existing response bindings for eight of these fields and add the missing `PRICE_UNIT` binding to the Price Unit box. Blank SAP values remain blank, numeric zero remains visible, and no sample or fallback display values will be invented.

## Technical details

- Update the Work Order Display component-column derivation in `src/pages/CreateWorkOrder.tsx` so these response keys appear only in Display mode; Create and Change tables remain unchanged.
- Reuse the existing case-insensitive live-row value reader and add display-only labels where needed.
- Extend `PEINH` aliases in `src/components/work-orders/OperationExternalDialog.tsx` with `PRICE_UNIT`; retain all existing aliases and first-nonblank behavior.
- Do not add an API call or alter the Display request, response normalization, Component Fetch behavior, SAP configurations, Create/Change payloads, action flags, or write mappings.

## Verification

- Add focused tests using the supplied values: `GL_ACCOUNT=0400003195`, `PRICE=74`, `CURRENCY=INR`, `PRICE_UNIT=1`, and `MATL_GROUP=ELEC_FABR`, plus coverage for the remaining four keys and blank/zero handling.
- Run the related Work Order Display and popup tests.
- Open Work Order Display in the browser with a controlled SAP reply, confirm all nine values in the Component table and Category popup, and confirm the existing Display GET body is unchanged.
- Check the preview build log for errors.
