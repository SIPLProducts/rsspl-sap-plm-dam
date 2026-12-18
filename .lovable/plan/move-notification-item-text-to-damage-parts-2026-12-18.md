# Move Notification Item Text to Damage Parts

## Scope
Move the existing Item Text field from Object Parts to Damage Parts in the shared Notification Create, Change, and Display screen. This is a presentation-only relocation.

## Changes
- Remove the Item Text header and input cell from Object Parts.
- Add the same Item Text header and input immediately after Damage Code Text in Damage Parts.
- Keep the input's current sizing, manual editing, loaded value, and `FETXT` binding unchanged.
- Keep Damage Code Text as a separate field with its existing binding; do not replace or rename it.
- Adjust the empty-row span to four columns for Object Parts and six for Damage Parts.
- Preserve widened Object Part Group/Code fields, row numbering, Add Item/removal, selections, validation, and Display's read-only behavior.
- Do not modify API requests, response parsing, payload builders, or mappings.

## Verification
Update affected screen tests to locate Item Text in Damage Parts, confirm it is absent from Object Parts, and verify typed text, explicit clears, and loaded Change/Display values survive tab switches. Run relevant existing mapping tests and check build results. Verify desktop/mobile Create, Change, and Display in the browser with controlled responses and unchanged simulated Save payload keys. No live SAP writes or QAS/Production deployment are included.
