# Keep the table hidden after a closed-order response

## Confirmed cause
The supplied SAP reply contains `STATUS: "FALSE"`, `MSGTXT: "Order 210000000402 is closed"`, an empty `OPERATION`, and zero confirmation counters.

`parseMassFetchResponse` currently treats the presence of the `OPERATION` key as evidence of an operation, even when its value is empty. Other nonblank values such as ORDER and MSGTXT keep that row alive. The Fetch screen also accepts parsed details without checking the SAP failure flag, and failed reads do not clear previously loaded details.

## Changes
1. Correct Mass Fetch parsing so failed SAP rows and message-only rows with empty operation identities cannot become line items. Preserve legitimate operation rows, including replies carrying a success message alongside operation data.
2. In both main Order Confirmation Fetch paths, require a successful HTTP response, no affirmative SAP failure, and usable operation data before displaying the table.
3. Clear loaded line data, selected lines, selected operation and any open Actual Data window when beginning a configured Fetch and when that Fetch fails. Return to the order-entry view while retaining the entered order number.
4. Continue showing the exact SAP closed-order message in SweetAlert. Dismissing the alert must not reopen the table. Only a later successful Fetch may show it again.

## Preserve
- Keep request bodies, API configuration selection, ZUSER_ID, SAP mappings, validations, Save success rules and no-retry behavior unchanged.
- Preserve legitimate successful Fetch and post-Save refresh behavior.
- Do not change alert wording or buttons, separate Display/Cancel screens, API Settings, database settings or QAS deployment.

## Verification
- Add the exact supplied failed reply as a regression fixture: it must produce no operation rows.
- Test a successful Fetch followed by the closed response, dismiss the alert, and verify that no table, selected lines or Actual Data window remains.
- Cover both Fetch paths, message-only failures, and successful operation rows with messages.
- Check the running app with controlled replies at desktop and phone widths, including dismissal and a later successful Fetch. Make no live SAP writes.
- Run focused Order Confirmation tests and confirm the build is clean.
