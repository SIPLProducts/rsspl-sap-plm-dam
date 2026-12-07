# Stop number boxes from changing when you scroll

## Cause
Number boxes in the browser change their value when you scroll the mouse wheel while the cursor is in the box. Each scroll step adds or subtracts 1, so values like Breakdown Duration, quantities or work can drift and even go negative. Hiding the up/down arrows earlier didn't switch this off.

## Fix (all screens at once)
- Scrolling over a number box that you're typing in no longer changes its value; the page simply scrolls as normal.
- Typing, pasting, keyboard entry, validations, and what is sent to SAP stay exactly the same.

## Technical details
- `src/main.tsx`: one app-wide `wheel` listener (capture, passive) that, when the event target is the focused `input[type=number]`, blurs it so the browser doesn't apply the wheel step and the page scrolls instead. No per-screen changes.
- Add a small test: a wheel event on a focused number input leaves its value unchanged.
