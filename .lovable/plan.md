# Notification Description and Long Text Layout

## Requested result
- Move **Description (QMTXT)** beside **Assembly** in Reference Object, using a single-line field matching the neighboring inputs.
- Replace the former Description textarea in Subject with **Long Text (LONG_TEXT)**, using the key you confirmed.
- Keep Additional Notes, attachments, all other fields, and existing functionality unchanged.

## Verified current behavior
- `NotificationWorkspace.tsx` places Assembly in Reference Object and Description in Subject.
- `CreateNotification.tsx` binds Description directly to the QMTXT form state and renders it as a full-width textarea.
- LONG_TEXT already exists in the notification template and uses the dynamic field state; dynamic header fields currently render as inputs under their assigned sections.
- The Create request builder overlays only keys present in the configured template and preserves its shape.

## Implementation
1. Move the existing QMTXT binding to a compact input immediately after Assembly. Preserve its required validation, loaded values, change tracking, and header summary.
2. Present the existing LONG_TEXT dynamic binding as a full-width multiline field in the former Description position. Remove its duplicate presentation from Additional API Fields.
3. Reuse API/user-driven values and configured field metadata. Keep QMTXT, LONG_TEXT, and Additional Notes independent; never copy one into another or invent default values.
4. Apply the layout consistently to both Create and Edit, which share this form. Stack fields naturally on narrow screens.

## Technical boundaries
- Limit changes to notification form presentation, field placement, and related tests.
- Reuse the existing dynamic state, hydration, and Create/Change overlays; preserve configured request key casing and nested templates.
- Do not inject LONG_TEXT into an endpoint template that does not contain it. If no supported binding is available, show it blank/read-only rather than inventing a request mapping.
- No changes to API settings, endpoints, middleware, CSRF, action popups, loading safeguards, SAP success checks, or write retries.
- Preserve Assembly's existing behavior; this request does not introduce a new Assembly mapping.

## Verification
- Test that Description appears next to Assembly and Long Text appears once in Subject.
- Verify separate QMTXT and LONG_TEXT values load and remain intact across tabs and background Edit refreshes.
- Run focused form and payload regression tests, checking that each edited value reaches its respective configured key without altering unrelated fields.
- Browser-check Create and Edit with controlled API responses, including field placement and Save safeguards; do not perform live SAP writes.