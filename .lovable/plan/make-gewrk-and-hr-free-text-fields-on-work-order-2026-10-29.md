# Make GEWRK and HR free-text fields on Work Order

## What's wrong
- **GEWRK** (HeaderData, Person responsible): the app guesses this is a number field because its saved sample value is `3750`. That's why it shows up/down arrows and won't accept letters.
- **HR** (Operations, the two "Un" columns — Work unit and Duration unit): these get the same number-only treatment when their saved sample looks numeric.

## Change
In `src/pages/CreateWorkOrder.tsx`, always treat these three fields as plain text inputs, whatever their sample value looks like:
- `GEWRK`
- `ARBEH` (Work unit)
- `DAUNE` (Duration unit)

What you type is kept exactly as entered and is no longer turned into a number. All other fields, the API settings and the save logic stay as they are.

## Check
- In Create Work Order, GEWRK shows no arrows and accepts letters.
- In Operations, both "Un" columns accept any text, such as `hr`.
