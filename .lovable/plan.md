# Notification start fields and Effect placement

## Changes
- Show **Notification Start Date** and **Notification Start Time** together in the Notification tab’s **Start/End Dates** section, before the existing required dates.
- Use the existing notification date/time values, as confirmed: **QMDAT** and **MZEIT**. Do not create separate start values or new API fields.
- Move the configured **Effect** control to **Responsibilities**, directly beside **Reported By**. Keep the pair together on wider screens and stack them on smaller screens.
- Remove Effect from its old position in **Malfunction data**, without moving or removing the remaining malfunction fields or Breakdown controls.
- Apply the shared layout to Create/Edit and preserve existing read-only behavior wherever applicable.

## Confirmed implementation details
- The screen already defines notification date/time controls and state, loads them from live QMDAT/MZEIT values, and includes them in Create and Change payloads. The shared workspace currently does not render those controls.
- Effect is rendered through configured dynamic fields and currently placed in the malfunction section. Reuse that same control and state in Responsibilities rather than creating a second value.

## Technical approach
- Update the shared workspace to render the existing date/time controls with the requested labels and relocate the configured Effect control.
- Use the Shadcn date picker with an interactive calendar wrapper for Notification Start Date, preserving the existing date state and SAP formatting. Keep seconds supported in the time control.
- Preserve configured request shapes, key casing, hidden fields, Create/Change overlays, CSRF handling, edit-verification guards, and action transports. No template sample values or invented API bindings.
- Retain Effect’s existing empty-value protection when relocating it; required dates and malfunction dates remain independent.

## Verification
- Test that Effect appears once beside Reported By and no longer appears in Malfunction data.
- Test date/time and Effect value retention across tab changes, live Edit hydration, and Create/Change payloads, including empty values and configured casing.
- Check the calendar, time entry, and layout on wide and narrow screens; run focused regression tests and check preview errors.
- Verify requests with controlled test responses, without creating or updating live SAP records. Live SAP success remains unverified unless a permitted, reachable test environment is available.

## Unchanged
All other fields, tabs, row actions, layouts outside the affected sections, API settings, and business behavior remain unchanged. The two configured End of Malfunction Date fields are outside this request.