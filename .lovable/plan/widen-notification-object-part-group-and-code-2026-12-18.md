# Widen Notification Object Part Group and Code

## Changes
- Apply the same wider presentation to Object Part Group and Object Part Code in the shared Create, Change, and Display table.
- Increase both controls from the existing 12rem minimum to a 20rem minimum, and allow them to grow to fit the full selected code and description.
- Remove single-line clipping only for these two controls, keeping their text on one line and reserving space for the dropdown arrow.
- Keep the matching columns aligned with their controls. Retain the existing table scrolling on narrower screens so the page itself does not overflow.
- Leave Item Text, item numbering/removal, Damage Parts, all other dropdowns, and the hidden Object Part Description field unchanged.

## Functionality preserved
Do not change lookup requests, selection handlers, API mappings, payload builders, validation, or Display's read-only behavior. Text remains supplied by the existing API options; no values are hardcoded.

## Verification
- Check all three screens in the browser with long group/code descriptions, including switching selections and narrow-screen scrolling.
- Confirm the full selected text fits without ellipses and the two columns stay aligned.
- Run the relevant existing Object Part, manual Item Text, and Notification mode tests and check build results. Distinguish any previously confirmed unrelated test failures.
- No QAS or Production deployment is included.
