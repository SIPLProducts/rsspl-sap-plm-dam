# Cancel Confirmation: use the "CANCEL DISPLAY" API to load the order

## What changes for the user
On Order Confirmation > Cancel Confirmation, pressing Search on an order sends your new API
(PUT `/dam/iw41/confirmation`, body `{"ACTION":"FETCH_DISPLAY","ORDER":"<order>","CANCEL":"X"}`)
and shows the reply in the existing table:
- Order description next to the order number.
- One row per operation (0010, 0020 …) with its description.
- Under each operation, its confirmations: confirmation no./counter, Final and Reversed ticks,
  posting date, work centre, actual work, unit, activity type, record type (e.g. I40).
- Zero values and 0000-00-00 dates stay blank. If SAP sends a message instead of data, that message is shown.

Ticking confirmations and pressing "Cancel Selected" works exactly as today (same cancellation API,
sends only ticked confirmation number + counter, reloads after SAP confirms success). After a
successful cancel, the list reloads with the new API.

## What stays the same
- Display Order Confirmation screen keeps using its own API (CANCEL = blank).
- If the CANCEL DISPLAY API is missing or switched off in API Settings, Cancel Confirmation falls back
  to the current Mass Fetch read.
- No other request or mapping changes.

## Technical details
- `sapOrderConfirmation.ts`: add `pickCancelDisplayConfig` = active PUT on */dam/iw41/confirmation
  whose template has ACTION=FETCH_DISPLAY and CANCEL=X (fallback: name contains "cancel display");
  make `pickFetchDisplayConfig` prefer templates whose CANCEL is not X so Display never picks it.
  Add `callOrderConfirmationCancelDisplay(cfg, order)` sending `{ACTION:'FETCH_DISPLAY', ...template, ORDER, CANCEL:'X'}`
  (CANCEL forced to X, ORDER from the screen).
- Reply parsed with the existing `buildFetchDisplayOverview` (already reads `confirmations`,
  `confirmationNo`, `confirmationCounter`, etc.), so rueck/rmzhl feed the existing cancel selection.
- `OrderConfirmationCancel.tsx`: `load()` uses the new config first, Mass Fetch as fallback; show
  activity type in the Activity column. Show SAP message text on empty replies.
- Tests: payload sends CANCEL "X" and the screen's order; config picking keeps Display and Cancel
  separate; sample reply (order 210000000341) maps confirmation 136301/2 with Final ticked under 0010.
- AGENTS.md: one rule on how the Cancel Display API is identified.
