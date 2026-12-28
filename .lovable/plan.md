# Order Confirmation SweetAlert API feedback

## Goal
Show Order Confirmation API success and error responses in SweetAlert, using SAP's actual response message instead of the current toast notification or raw response JSON, while preserving existing requests and screen behavior.

## Current state
- `src/pages/OrderConfirmation.tsx` uses `toast.success` and `toast.error` for Fetch, mass Save, and single Confirm API outcomes.
- Single Confirm already extracts `MSGTXT`/`MESSAGE` through `getSapOrderConfirmationBusinessResult`; mass Save extracts row messages through `parseMassCreateResponse`.
- The supplied response contains `MSGTXT: "Order 210000000402 is closed"`; the feedback should show that text, not the surrounding JSON.
- A message-only Mass Fetch reply can currently be shaped like an operation row, so the Fetch path must distinguish API feedback from real order lines.

## Changes
1. Add a small Order Confirmation alert helper using SweetAlert with the existing app styling: success or error icon, the API message as plain text, and one OK button.
2. Replace only API-result toasts on the main Order Confirmation screen:
   - Mass Fetch and the fallback order-details Fetch.
   - Mass Save (`MASS_CREATE`).
   - Single Confirm/Create.
3. Prefer SAP's `MSGTXT` or `MESSAGE` text. Join multiple returned row messages in order, and use the existing app fallback only when SAP supplies no message. Never display raw JSON or `[object Object]` in the alert.
4. Treat a message-only Fetch reply as API feedback rather than an operation line, so a closed-order response is shown as an error and does not open a false line-items table.
5. Keep local validation and missing-configuration warnings in their current format. Leave the separate Order Confirmation Display, Cancel Confirmation, and API Settings screens unchanged.
6. Preserve API configuration selection, request bodies, `ZUSER_ID`, field mappings, line selection, validations, success rules, post-save refresh/navigation, and no-retry behavior. No database, SAP configuration, or deployment changes.

## Verification
- Add focused tests for exact `MSGTXT`/`MESSAGE` extraction, success and error SweetAlerts, multiple mass-Save messages, and the message-only closed-order Fetch response.
- Run the existing Order Confirmation selection, payload, and response-parsing tests to confirm requests and success behavior are unchanged.
- In the browser with controlled SAP replies, verify a success alert and an error alert showing exactly `Order 210000000402 is closed`, with no raw JSON and no duplicate toast; check desktop and phone-width layouts.
- Confirm the project build/status checks pass. Live SAP acceptance and QAS deployment are not part of this change.
