# Result Recording Change: single Inspection Lot entry

## Scope
Replace the top four fields—Plant, From Date, To Date and Inspection Type—with one Inspection Lot input, beside the existing Get Details button. Apply this only to Result Recording Change.

## Confirmed current behavior
- The Change screen currently requires Plant to load a LIST, then uses the selected lot to load characteristics through GET.
- The existing GET helper already accepts an Inspection Lot and sends `{GET:{INSPLOT}}` through the configured SAP connection. It validates blank input, SAP errors and returned lot identity.
- Measured Value editing is UI-only; there is no Save or Submit connection.

## Changes
1. Keep the existing input styling, labels, spacing, border treatment and Get Details button. Replace only the four top inputs with Inspection Lot, using a compact desktop row and stacked phone layout.
2. Store the entered lot in the screen’s URL state. Get Details loads that lot directly using the existing GET helper, without requiring hidden Plant/date/type values or sending a LIST request.
3. Clear the previous loaded result and temporary edits when the lot changes, when reloading, or when the SAP environment changes. Prevent an older response from appearing under a newer lot.
4. Retain the Inspection Lots table, Filter Order control, View interaction, characteristic details and Split/Close behavior. Show only metadata actually returned by SAP; do not invent Plant, dates, order or equipment values. The entered lot identifies the lookup, not a successful SAP result.
5. Preserve editable Measured Value drafts, read-only returned values, valuation labels and the existing UI-only notice. Keep errors and loading states visible; blank Inspection Lot must produce a clear validation message without a request.
6. Leave Result Recording Create, Display, Usage Decision screens, shared API contracts and sidebar navigation unchanged.

## Technical details
- Limit implementation to the Change page, its focused tests, and a Change-only response adapter if needed to retain returned lot metadata.
- Reuse `fetchRecordingDisplayCharacteristics` and existing configured SAP transports unchanged.
- Inspect the existing GET response handling during implementation before exposing header metadata. Keep missing metadata empty and never manufacture a successful table row for an error or unavailable response.
- No new endpoint, settings changes, persistence, Save or Submit request.

## Verification
- Test blank input, exact GET.INSPLOT payload, trimming with leading zeros preserved, SAP failures, unavailable results and mismatched lot identity.
- Test changing/reloading lots resets temporary edits, preserves Split/Close, and never sends LIST or write actions.
- Check the screen in light and Glass themes on desktop and phone: only one top input, aligned Get Details button, unchanged lower sections.
- Run focused Change/Display regression tests and confirm a clean compilation result.
