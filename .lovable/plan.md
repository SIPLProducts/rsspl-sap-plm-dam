# Work Order Indicator mapping

## Goal
Automatically show **1 – Planned** when Order Planning ID is `1` and **2 – Unplanned** when it is `2`, and send the selected code to SAP without changing unrelated functionality.

## Confirmed findings
- The supplied SAP response contains `ORDPLANID: "1"`.
- The Control tab displays Order Planning ID through `ORDPLANID`, but its separate Planning indicator uses `PLKNZ` / `IPHAS`.
- The current indicator has three radio choices: Planned (`1`), Immediate (`2`), and Unplanned (`3`). This differs from the requested two-value mapping.
- Create and Change use configured payloads; Change supports both itemized and legacy request shapes. The fix must cover both without changing unrelated fields.

## Changes
1. Replace the Planning indicator choices with an Indicator dropdown containing **1 – Planned** and **2 – Unplanned**, keeping the existing Control section styling and placement.
2. Bind the dropdown to Order Planning ID (`ORDPLANID`) as the shared value. Loaded `1` selects Planned and loaded `2` selects Unplanned, including numeric SAP values.
3. Keep Order Planning ID and Indicator synchronized when either is edited. Loading another order must update the selection without overwriting user edits with late responses.
4. Pass the selected code, not its label, through the existing Create and Change payload mapping. Preserve configured key casing, wrappers, SAP-only fields, and all Operations, Components and Services data. Do not write unrelated `PLKNZ` / `IPHAS` values merely to make the selection appear.
5. Keep Display read-only and show the same matching selection. Blank or unsupported IDs must not silently become Planned or Unplanned.

## Verification
- Add tests for ID `1` → Planned and ID `2` → Unplanned, including loaded numeric values.
- Test changes in both directions between the dropdown and Order Planning ID.
- Check outgoing Create and both Change request shapes contain the selected Order Planning ID and preserve unrelated fields.
- Check blank/unsupported values and read-only Display behavior.
- Exercise the selection and outgoing requests in a controlled browser check; inspect the latest build results.
- Save the mapping requirement in project memory during implementation.

## Technical details
Update the shared Control layout in `workOrderPresentation.ts` and its state binding in `CreateWorkOrder.tsx`. Extend the existing Create/Change mapping only where needed to carry `ORDPLANID` through the configured request field. Reuse existing configuration and SAP transports; no connection, database, CSRF, validation or retry changes.

## Boundaries
No live SAP writes are needed for verification. QAS deployment and live SAP acceptance are separate from this change.
