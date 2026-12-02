# Fix loading spinners on Work Order, Notification, Order Confirmation and Measuring Document screens

## What is wrong today
The badge only reacts to a handful of hand-picked "busy" switches on each screen, so many SAP requests show nothing, for example:
- Work Order Change: Release, Technical/Business Completion and Cancel Business Completion buttons, component material lookup, and Services popup lookup.
- Notifications list: Complete, Put in Process, Postpone, Set/Reset Deletion Flag, and the detail drawer read.
- Order Confirmation: the older order-details fetch path and some background reads.
- Background settings reads that happen when a screen opens.

## Fix
Count SAP requests at the single place every request goes through, and show the badge whenever that count is above zero on these four screen groups. Every request then turns the spinner on, and it turns off when the reply arrives, whether SAP succeeds, fails or times out.

## What you will see
- The same top-right badge, now on every SAP request on Work Orders, Notifications, Order Confirmation and Measuring Documents (lists, Create, Change, Display and number-entry pages).
- It disappears as soon as all running requests finish.
- Other screens are not affected.

## What stays the same
All layouts, buttons, payloads, validations, messages and SAP replies are unchanged. The counter only observes requests; it never changes, delays or retries them.

## Technical details
- New `src/lib/sapActivity.ts`: in-flight counter with `beginSapRequest()`/`endSapRequest()` and a `useSapBusy()` hook (`useSyncExternalStore`).
- Wrap the body of `callSapViaProxy` (`src/lib/sapConfig.ts`) and the direct `fetch` in `src/lib/sapWorkOrderLookup.ts` with begin/`finally` end; return values and errors pass through untouched.
- Render one `ApiBusyIndicator` in `AppLayout.tsx` when `useSapBusy()` is true and the path starts with `/work-orders`, `/notifications`, `/order-confirmation` or `/measuring-documents`; keep per-screen "Saving to SAP…" labels by retaining the existing page badges only for their label, or remove the page-level badges to avoid two badges (badges are merged so only one shows).
- Add a small test confirming the counter returns to zero after both a successful and a failing request.
