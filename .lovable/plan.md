# Populate Component Category popup from Component Fetch

## Confirmed findings
- Component Fetch currently retains description, unit, category, plant and storage location, but drops the highlighted purchasing and pricing fields.
- The Component Category popup reads saved popup drafts and live Work Order component details; fetched values are currently applied only to table cells.

## Changes
1. Retain the highlighted Component Fetch response fields for the matching component and populate the existing popup boxes:

   | Response key | Popup field |
   |---|---|
   | `pur_group` | Purchasing Group |
   | `purch_org` | Purchasing Organization (beside Purchasing Group) |
   | `matl_group` | Material Group |
   | `price` | Price |
   | `currency` | Currency |
   | `price_unit` | Per |
   | `gl_account` | Cost Element |

2. Keep these fetched values isolated to the selected component. Preserve explicit popup edits when reopening the same component; discard obsolete fetched values when its material changes. Respect empty response values and numeric zero rather than substituting screenshot examples.
3. Keep existing table mappings, Component Fetch configuration/request, lookup triggers and stale-response protections unchanged. Do not introduce a new API call when opening the popup.
4. Leave Requirement Qty, Requisitioner, Tracking Number, Purchase Requisition, Operations/Services popups and all SAP write payloads unchanged. These additional fetched values remain presentation-only.

## Technical approach
- Extend response handling with separate component-popup metadata rather than routing additional fields through table-cell updates.
- Supply that metadata to the component popup through its existing draft/value initialization path, without changing shared Operations popup mappings.

## Verification
- Add focused response tests using the supplied sample: Material Group `ELEC_FABR`, Price `74.00` (numeric value `74`), Currency `INR`, Per `1`, Cost Element `430000005`; also cover blank purchasing fields, zero prices and failure responses.
- Run existing Component Fetch and relevant popup regression tests.
- Verify in the browser with controlled SAP responses that the correct component shows the values, reopening retains edits, changing material does not retain obsolete values, and another component and the Operations popup remain unaffected. Confirm the outgoing Component Fetch body is unchanged. Live SAP verification depends on connectivity.
