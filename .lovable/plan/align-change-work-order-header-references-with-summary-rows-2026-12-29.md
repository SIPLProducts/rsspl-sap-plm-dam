# Align Change Work Order header references with summary rows

## Requested layout

In the Change Work Order header only, place the reference fields into the existing summary rows:

```text
Order Type         Priority       Company Code       Equipment
Maintenance Plant  Plant          Main Work Center   Functional Location
System Status      [existing status text]
User Status        [existing status text]
```

Keep the title, order number, Save and Cancel controls unchanged. Retain existing label sizes, colors and consistent spacing. On narrower screens, wrap the groups neatly without clipping long values.

## Confirmed current layout

The header currently renders its summary fields in a three-column group, with Equipment and Functional Location in a separate two-column block beside the title. This puts both references above the requested summary rows.

## Changes

1. In Change only, render Equipment as the fourth field of the Order Type row and Functional Location as the fourth field of the Maintenance Plant row.
2. Keep both status rows full width beneath these rows, with aligned labels and wrapping text.
3. Remove the separate reference block in Change only to avoid duplicate fields. Create and Display retain their existing layout.
4. Keep blank fields omitted while reserving their grid positions so other fields do not shift into the wrong row.

## Technical details

- Limit changes to the header presentation in `src/pages/CreateWorkOrder.tsx` and Change-scoped styles in `src/styles/work-order-workspace.css`.
- Continue reading Equipment through `headerValue('EQUNR')` and Functional Location through `headerValue('TPLNR')`; preserve all other field lookups.
- Use explicit four-column placement for the two summary rows on wide screens and orderly wrapping on smaller screens.
- Do not modify editable fields elsewhere, event handlers, SAP request builders, payload mappings, validations or API configurations.

## Verification

- Check alignment and spacing on desktop, tablet and phone in Light, Dark and Glass themes.
- Check long reference/status values and each reference missing individually.
- Confirm no duplicate references, unchanged displayed values and unchanged Create/Display layouts.
- Run relevant existing Work Order tests and check compilation.
- Do not publish or deploy to QAS as part of this change.
