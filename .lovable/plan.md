# Align Notification Breakdown Duration and Unit

## Requested change
Place **Breakdown Duration Unit** immediately beside **Breakdown Duration** on the same row in the Breakdown section of every Notification form: Create, Change and Display.

## Scope
- Keep Breakdown Indicator above the paired fields.
- Preserve both labels, consistent control heights, aligned input edges and comfortable spacing.
- Keep the pair together at the supplied screen size and adapt its widths for smaller screens without overlapping labels or controls.
- Keep values, unit choices, automatic duration calculations, editing permissions, validations and SAP requests unchanged.

## Implementation
1. Update the shared Notification workspace, which is used by Create, Change and Display, to render duration and unit inside one locally scoped horizontal field group.
2. Handle both configured unit fields and the existing fallback unit control. Identify unit fields by their existing key/label aliases and place the same control beside duration, removing it from its former placement to prevent duplicates.
3. Adjust only the pair’s presentation rules so existing Notification label/input styling does not force the unit onto another row. Leave other Breakdown fields, Start date, End and other tabs untouched.

## Verification
- Run existing Notification workspace, duration and unit-related regressions.
- Check Create, Change and read-only Display in the browser with controlled SAP responses, including configured and fallback unit controls.
- Verify the two controls share a row at the supplied viewport and a wider desktop size, with no overlap on narrow screens.
- Confirm duration/unit values survive tab changes, unit selection still updates its existing value, and Display remains read-only.
- Confirm clean compilation before completion. No live SAP writes, configuration changes or QAS deployment are included.

## Technical details
- Shared rendering: `src/components/shared/NotificationWorkspace.tsx`.
- Field recognition: existing Notification key/label matching conventions in `notificationFieldGroups`.
- Locally scoped presentation: `src/styles/notification-workspace.css` if needed.
- Keep controls supplied by `CreateNotification.tsx` and their state handlers intact; no changes to Create/Change payload builders or SAP transports.
