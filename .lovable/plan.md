# Create and Change Work Order: Component purchasing fields

## Confirmed findings
- The nine highlighted fields already load into the Component Category popup through response aliases.
- Confirmed component popup edits are stored separately and neither Create nor Change passes them to its payload builder.
- The saved Create template contains all nine keys on its first component, but only Purchasing Group on its second. The saved Change component template contains Purchasing Group but lacks the other eight keys.

## Requested update
Connect all nine fields to their corresponding component row in both Create and Change, using the existing Category / External popup. Keep the Display Purchasing tab read-only and leave the Component table layout unchanged.

| Field | Popup field | Component request / response key |
|---|---|---|
| Purchasing Group | EKGRP | EKGRP (also accept PUR_GROUP in fetch replies) |
| Cost Element / G/L Account | SAKTO | GL_ACCOUNT |
| Price | PREIS | PRICE |
| Currency | WAERS | CURRENCY |
| Price Unit / Per | PEINH | PRICE_UNIT |
| Material Group | MATKL | MATL_GROUP |
| Purchasing Organization | EKORG | PURCH_ORG |
| Requisitioner | AFNAM | PREQ_NAME |
| Tracking Number | BEDNR | TRACKINGNO |

## Implementation
1. Share the nine component-only read/write aliases so loading, popup edits and submission use the same mapping. Accept existing aliases without changing unrelated mappings.
2. Pass each component's confirmed popup values to both payload builders, keeping them separate from operation and service values. Use matching current-material fetch values when available; preserve user edits over fetched values. Ignore stale replies from a previous material.
3. Include the nine requested keys on every submitted component, including later and newly added rows, even where the saved template omits them. Extend only these explicitly requested component fields; do not modify saved API configurations or add description keys to writes.
4. Populate Change from live SAP component values, then apply actual user edits, including explicit clears. Create uses current form/fetch values rather than saved sample prices, accounts or currencies. Preserve numeric zero and the leading zeros in G/L Account; use numeric Price and Price Unit when populated, without inventing values for blank fields.
5. Assign Change component action flags after applying the final mapped values. Keep existing CREATE, CHANGE and DELETE rules. Apply the final Component Operation Number before assigning its flag as well, so an operation-number-only edit is not submitted without a change flag.
6. Preserve API selection, request envelopes, endpoint addresses, SAP system isolation, CSRF handling, messages and existing save/readback behavior. Operations and Services mappings remain unchanged.

## Validation
- Add focused tests for each of the nine mappings in both Create and Change.
- Cover a second component with different values, missing template keys, unchanged live values, explicit clears, zero values, leading-zero accounts, a new component, removed components and a material change.
- Assert final action flags, including an operation-number-only edit, and ensure component values never leak into Operations or Services.
- Run the relevant existing payload, popup, component-action and operation-number tests.
- Verify Create and Change in the browser with controlled SAP responses: open the popup, change values, save, inspect the outgoing component rows and reopen the returned order. Do not create or modify a real SAP order during automated checks.

## Scope boundary
This does not expand the existing Change readback verifier to comprehensively verify every Operations, Components and Services value; that would be a separate change. Browser checks will verify the requested mapping and submission, while real SAP persistence depends on the connected SAP service.
