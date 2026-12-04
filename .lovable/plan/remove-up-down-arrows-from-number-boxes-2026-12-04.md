# Remove up/down arrows from number boxes

## What changes
The small up/down arrows inside number boxes (e.g. Duration, No. of Capacities in Work Order Operations) disappear across the whole app. Boxes stay typeable; values, checks, calculations (Work = Capacities x Duration) and SAP requests are unchanged.

## Technical details
- Add a global rule in `src/index.css` (base layer) for `input[type=number]`: hide `::-webkit-inner-spin-button` / `::-webkit-outer-spin-button` (`-webkit-appearance: none; margin: 0`) and set `-moz-appearance: textfield; appearance: textfield`.
- No component, type or logic changes. Verify build.
