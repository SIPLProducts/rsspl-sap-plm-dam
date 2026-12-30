# Start Create Work Order Components empty

## Current behavior
- A new Create Work Order initializes its visible Component rows from the configured Create template, both on first render and when the configuration finishes loading. A template with two rows therefore opens with `Components (2)` before Add is clicked.
- The table already has an empty-state message, and Add already allocates the next item number and creates a row from configured component metadata.
- Change and Display hydrate their Component rows from the loaded SAP order and must continue showing those rows.

## Changes
1. Add a Create-only component-template split, analogous to the existing Operations handling: remove configured Component rows from the initial visible table while retaining the first configured row separately as the Add template.
2. Initialize a new Create screen with zero Component rows and an empty configured `COMPONENTS` array. Configuration hydration must not reintroduce template rows or overwrite Component rows the user has already added.
3. Keep the existing table headers and empty-state message. The tab count must reflect zero rows initially and increase only when Add creates rows.
4. Update Add to copy the retained template row's hidden SAP-only fields, blank the visible fields as it does today, and preserve existing item numbering, delete behavior, Component Fetch, F4 search, validations and Create/Change request builders.
5. Leave Change and Display initialization, SAP-loaded rows, purchasing views and all API mappings unchanged.

## Verification
- Add focused tests proving Create starts empty even when the configured template contains two Component rows; the first Add creates `0010`, the second creates `0020`, and configured hidden metadata remains available to the request.
- Update existing Component lookup tests to click Add before entering Material or Quantity, then verify the current fetch behavior still passes.
- Verify an empty Create request omits `COMPONENTS`, while filled added rows retain their existing SAP mappings.
- Check Create in the browser with simulated configuration/SAP replies: empty table on opening, correct tab count, Add/remove behavior and Material/Quantity lookup. Confirm Change and Display still render their supplied SAP Component rows.
- Run the focused Work Order tests and review the build result. No live SAP writes or QAS deployment are included.
