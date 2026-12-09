# Bind Maintenance Plant to Plant on Work Order

## What you will see
- On Work Order Create and Change, the Maintenance Plant box fills in with the same value as Plant (e.g. 3750) as soon as Plant has a value, including when Plant is filled by an Equipment or Functional Location lookup.
- Changing Plant updates Maintenance Plant too. You can still pick a different Maintenance Plant with its search button; once you do, Plant changes no longer overwrite it.
- On Change and Display, a Maintenance Plant that SAP returns for the order is shown as is. Only when SAP sends it empty does it show the Plant value.
- The value in the Maintenance Plant box goes to SAP under its existing Maintenance Plant key (SWERK) in both Create and Change. All other fields and mappings stay the same.

## Technical details
- `src/pages/CreateWorkOrder.tsx`: in the header field binding, when the Plant field (the starred plant slot) updates and SWERK has not been edited by the user, also call the existing configured-value update for `SWERK` with the same value; track a `swerkTouched` flag set by direct SWERK edits/F4 picks.
- On load of a live order, if SWERK is blank, seed the box from the loaded Plant value (display + existing configured value path), never overwriting a non-blank SAP SWERK.
- No new keys added to payload builders; SWERK already exists in the configured Create template and Change mapping, so the box value flows through current overlay logic.
- Add a small test: Plant 3750 with blank SWERK yields SWERK 3750 in the outgoing Create body; a user-picked SWERK is kept when Plant changes.
