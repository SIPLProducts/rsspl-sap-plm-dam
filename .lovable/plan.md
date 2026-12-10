# New screen: Cancel Confirmation

A new screen under **Order Confirmation → Cancel Confirmation** in the sidebar, matching the SAP "Cancel PM Order Confirmation: Operation Overview" screenshot and the look of the Display screen you already have.

## What the user will see
1. Title "Cancel PM Order Confirmation: Operation Overview".
2. **Order** box with a search button and the order description beside it (same as Display).
3. Panel "Confirmations for Operations and Suboperations": one table with columns Co, Op., SubO, Ca., Spl, Confirmation, F, C, Pstg Dt., Work Ctr, Act. Work, Unit, Activity, Description, Re.
   - Operation rows (0010, 0020…) in green with their description.
   - Each confirmation line underneath has a tick box on the left to select it; selected lines are highlighted in the gold accent (like SAP's orange row). F and C show as read-only ticks.
4. A **Cancel Selected (n)** button, grey until a line is ticked. It asks "Cancel n confirmation(s) for order …?" before doing anything.
5. Loading, "No confirmations found" and error messages as on Display.

## How it works
- Loading uses the same Order Confirmation lookup the Display screen already uses (nothing new).
- Cancelling uses the existing Cancel Confirmations SAP connection from API Settings, sending only the ticked lines, exactly as the Order Confirmation screen does today. Success only when SAP confirms every line; the list then reloads. If that connection isn't set up, the button explains it and sends nothing.
- No change to the existing Order Confirmation or Display screens, or to any SAP request.

## Technical details
- New `src/pages/OrderConfirmationCancel.tsx`, lazy route `/order-confirmation/cancel` in `App.tsx`, sidebar child in `AppSidebar.tsx` (same permission as Display).
- `orderConfirmationDisplay.ts`: add optional `rueck`/`rmzhl` to each line (read from CONFIRMATION_INPUT or row CONFIRMATION_NUMBER/RUECK and CONFIRMATION_COUNTER/RMZHL), display-only; existing tests unchanged plus one for these.
- Cancel via `pickMassCancelConfig` + `buildMassCancelPayload` + `parseMassCancelResponse`, `confirmDialog` for confirmation, single-flight guard; lines missing RUECK/RMZHL can't be ticked.
