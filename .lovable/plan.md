# Blue ring spinner across the app

## What you'll see
- **Centered "Loading..." overlay**: a modern blue circular ring spinner on a soft dimmed, blurred backdrop. It appears on every screen, not only the four it covers today, while the app is talking to SAP. Saves show "Saving...". It goes away as soon as SAP answers, whether it worked or failed (errors included). It replaces the small top-right pill.
- **While the overlay shows, the screen can't be clicked**, so Save, Create, Release and similar buttons can't be pressed twice.
- **Small inline ring spinners**, the same blue ring at button size, replace the current grey spinning icons:
  - inside buttons while they work (e.g. "Saving...");
  - in F4 lookup popups while their lists load (Functional Location, Equipment, Planner Group, Damage, Cause and others);
  - in tables and lists while data loads.
- Buttons that already disable themselves while busy keep doing so. Any submit button that shows a spinner is also disabled until the call finishes.

## What stays the same
- All screens, layouts, SAP requests, validations and messages (SweetAlert results, warnings) are unchanged. Only how loading looks changes.
- Background lookups that open a popup (F4 lists) show their own small spinner instead of the full-screen overlay, so typing isn't blocked.

## Technical details
- New `src/components/shared/RingSpinner.tsx`: an SVG ring (track plus a rotating arc), sizes xs/sm/md/lg, `motion-reduce` respected. Color comes from a new `--spinner` HSL token (blue) in `index.css`, so nothing is hardcoded and the emerald primary is untouched.
- `ApiBusyIndicator` becomes a centered portal overlay at z-[1100] with `aria-busy`. It catches pointer events to block duplicate clicks, and its label follows the existing loading/processing state.
- `AppLayout`: show it on all signed-in routes, dropping the `isSapActivityScreen` limit. `sapActivity` tracking already clears in `finally`, so it hides on success or error.
- Add an optional `silent` flag to `trackSapRequest`/`callSapViaProxy`, used by F4 lookups so they don't trigger the overlay. Default behavior is unchanged.
- Replace `Loader2 animate-spin` uses (about 30 files) with `<RingSpinner size="sm" />`. This is visual only, and the props and disabled logic around them stay as they are.
- Update the `sapActivity` tests for the all-routes rule and the silent flag.
