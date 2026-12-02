# Loading spinners for Order Confirmation and Measuring Document screens

## What you will see
- The same top-right "Loading from SAP…" / "Saving to SAP…" / "Processing in SAP…" badge used on Work Orders and Notifications.
- Order Confirmation: while fetching an order's lines (Mass Fetch), while Save sends confirmations, and while Cancel Confirmation runs.
- Create Measuring Document: while measuring-point details load and while the document is saved.
- Display Measuring Document: while the document is fetched.
- The badge disappears as soon as SAP replies, success or error.

## What stays the same
- All layouts, fields, buttons, payloads, validations and messages are unchanged; the badge is display-only and does not block clicks.
- The Measuring Documents list does not call SAP, so it gets no badge.

## Technical details
- Reuse `src/components/shared/ApiBusyIndicator.tsx`.
- OrderConfirmation.tsx: `active={fetchingDetails || saving}`; label "Saving to SAP…" when saving.
- CreateMeasuringDocument.tsx: `active={saving || mpLoading}`.
- DisplayMeasuringDocument.tsx: `active={loading}`.
- Existing flags already clear in `finally`; no SAP helper or API changes.
