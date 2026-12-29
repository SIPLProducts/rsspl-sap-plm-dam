# Place User Status beside System Status

## Scope

Update only the Change Work Order header shown in the screenshot. Keep all other fields, Create/Display layouts and existing actions unchanged.

## Confirmed current layout

System Status and User Status are already rendered with their existing field bindings. Change-specific styling currently puts them on separate full-width rows.

## Requested arrangement

```text
Order Type         Priority       Company Code       Equipment
Maintenance Plant  Plant          Main Work Center   Functional Location
System Status [existing text]     User Status [existing text]
```

Place System Status on the left and User Status beside it on the right. Align the labels and the first line of each value, with consistent spacing. Allow long status text to wrap without truncation or overlap. On phones, stack the two status fields neatly when horizontal space is insufficient.

## Technical details

- Make this a styling-only change in `src/styles/work-order-workspace.css`, scoped to the Change Work Order header.
- Place the status fields side by side in the summary grid, allowing each its own label/value space.
- Retain the existing lookups: System Status uses `headerValue('TXT04')` and User Status uses `headerValue('STATUS')`.
- Preserve existing label sizes, colors, blank-field omission and the Equipment/Functional Location row placement.
- Do not modify rendering logic, SAP payload builders, mappings, validations, API configurations, Save or Cancel behavior.

## Verification

- Check desktop, tablet and phone layouts in Light, Dark and Glass themes.
- Verify aligned status labels/values, long text wrapping, and either status absent without the other moving unexpectedly.
- Confirm the other header rows and Create/Display retain their current arrangement.
- Run relevant existing Work Order control tests and check compilation.
- No publishing, live SAP writes or QAS deployment.
