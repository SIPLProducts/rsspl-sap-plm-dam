# Shorten Record Type Description

## Change
- In the Order Confirmation Display table, show **Final Confirmation** for I40 and **Partial Confirmation** for I20 instead of the longer “Time ticket PM …” descriptions.
- Keep the column heading, position, Record Type codes and all other columns unchanged.

## Preserve
- Keep existing SAP response bindings, API configurations, requests and functionality unchanged.
- Apply the shorter wording only to the displayed description, including when SAP returns the matching “Time ticket PM final confirmation” or “Time ticket PM partial confirmation” text.
- Preserve unrelated SAP-provided descriptions and existing handling of unknown codes.

## Technical approach
- Update the display-only `recordTypeText` formatter and its fallback descriptions in `orderConfirmationDisplay.ts`.
- Normalize the two matching SAP descriptions to the requested short labels without changing parsed response values.

## Verification
- Update and run the relevant description tests for I20, I40, matching SAP descriptions, unrelated SAP text and unknown codes.
- Check the populated Display table in the browser using controlled SAP replies and confirm only the description wording changes.
