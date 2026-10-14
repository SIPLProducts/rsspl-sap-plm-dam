# Remove the Description field character limit

## Goal
Let users type a full-length description on the Notification screen. Today the Description (QMTXT) box silently stops accepting characters at 40.

## Root cause (confirmed)
`src/pages/CreateNotification.tsx` line 1341: the Description input has `maxLength={40}`. This is the only restriction — no validation rule, no payload truncation, and no other length check exists for QMTXT anywhere in the code.

## Changes
1. **`src/pages/CreateNotification.tsx`** — remove the `maxLength={40}` attribute from the Description input. Nothing else changes: the value still flows into the Create/Change payloads as `QMTXT` exactly as typed.

## Verification
- Confirm no other QMTXT length checks remain (search already shows none).
- Run the test suite and build.
- In the controlled preview, type a description longer than 40 characters and confirm the full text is accepted and included in the payload (sample data only, no live SAP write).

## Note
SAP's standard short-text field (QMTXT) is 40 characters on the SAP side. Removing the app's limit lets you type freely, but SAP itself may still reject or truncate longer text when saving. Longer text is normally stored in the notification's Long Text field, which already has no limit.
