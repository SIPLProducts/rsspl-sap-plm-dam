# One SAP message at a time in Order Confirmation

## Confirmed cause
The mass Save handler joins all SAP response messages with newline characters before opening SweetAlert. The screenshot contains two different confirmation numbers, so these are separate SAP results deliberately combined into one popup—not duplicate Save requests.

## Display choice
Show each returned SAP message separately, in response order. Clicking **OK** dismisses the current message and opens the next. Keep the exact SAP wording and confirmation numbers; do not discard a result or replace it with an invented summary.

## Changes
1. Extend the Order Confirmation alert presenter to accept individual messages and display them sequentially, with only one message visible at a time. Keep existing single-message callers and themed styling.
2. Pass the mass Save message array directly to the presenter for both success and error outcomes instead of joining it. Preserve the existing success/error classification and fallback when SAP supplies no message.
3. Serialize Order Confirmation result alerts so a refresh error or another result cannot replace an undismissed message. Preserve the existing background refresh and suppressed refresh-success feedback; present a genuine refresh error separately.
4. Keep request payloads, selected-line handling, SAP success rules, validations, Save safeguards, and closed-order table behavior unchanged. Do not alter other modules or the separate Display, Cancel, and API Settings screens.

## Technical details
- Scope changes to `src/lib/orderConfirmationResponseAlert.ts`, the mass Save feedback calls in `src/pages/OrderConfirmation.tsx`, and focused alert tests.
- Keep an SAP message intact even when its text contains line breaks; separate messages by response entries, not by splitting text.
- Await each SweetAlert dismissal before presenting the next queued message; do not replay any SAP request.

## Verification
- Replace the existing combined-message expectation with tests proving the second popup does not open until the first is dismissed.
- Test two distinct success replies matching the screenshot, multiple error replies, single-message and empty-message fallbacks, and an overlapping refresh error.
- Retain tests for unchanged Save payloads, one refresh, and closed-order table hiding.
- Use controlled browser replies on desktop and phone to verify one message at a time and OK progression without live SAP writes.
- Check compilation after implementation. No publication or QAS deployment is included.
