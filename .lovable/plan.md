# Editable SAP Work Order Edit screen

## Confirmed cause
- All ten SAP tabs are already clickable.
- Fields without a matching configured field are rendered as read-only inputs.
- Costs, Partner and Objects tables render plain text or empty messages, with no data-entry rows.
- Operations and Components depend on configured columns, and Edit restricts editing to a fixed key list.

## Changes
1. Keep the supplied SAP layout and ten tabs: HeaderData, Operations, Components, Costs, Partner, Objects, Additional Data, Location, Planning and Control.
2. Render every field in the SAP reference catalog independently of request payload keys. Replace read-only placeholders with editable controls, using date, time, number and checkbox controls where appropriate. Keep existing configured controls and their bindings intact.
3. Provide editable table cells and Add/Remove controls for Costs, Key figures, Partner and Objects, including when SAP returns no rows. Preserve existing Operations/Components behavior and expose reference columns even when mappings are missing; remove payload-based editing restrictions.
4. Retain entered values across tab switches. Populate available live SAP values without inventing defaults, and prevent late loading from overwriting user input. Reset UI-only values when a different order is opened. Shared fields shown in multiple places remain synchronized.
5. Keep SAP-connected edits saving through the existing integration. Unmapped fields and rows remain editable screen-only values, retained while this order screen is open; they are not sent to SAP or reported as saved there. If an order-number box is editable for presentation, its screen-only edit must not change the selected SAP record or update target.

## Technical approach
- Use the SAP presentation catalog as the visibility source, with stable field/column identities and control types—not the POST/PUT template.
- Maintain separate UI-only field and table state; never merge unmapped edits into `ConfiguredPayload`, live SAP responses or request builders.
- Resolve configured bindings once and reuse them wherever a field appears. Hydrate presentation values from the selected order's live detail response without discarding response metadata.
- Keep endpoints, authentication, CSRF, request structure, SAP result handling and existing navigation unchanged. Scope this change to Edit; preserve Create and the Work Orders list.
- Update the Work Order architecture rule and project requirement to document editable UI-only fields without changing SAP contracts.

## Verification
- Test all ten tabs and reference controls with complete, partial and absent mappings.
- Verify typing, dates/times, checkboxes, editable table cells, Add/Remove and tab-switch retention, including an empty Objects table like the uploaded reference.
- Confirm UI-only edits do not alter the SAP request, while mapped edits still appear under their existing configured keys; preserve nested metadata and the selected order identity.
- Test late hydration and switching orders to prevent overwrites or cross-order values.
- Check Edit in the browser at wide and narrow widths, plus Create regression tests. Use controlled SAP responses for save/readback checks; do not perform live SAP writes.

**Limit:** Making an unmapped field editable does not make it persist in SAP; saving those fields to SAP requires a supported API mapping, which is outside this UI-only change.