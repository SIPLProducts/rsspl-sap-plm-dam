# Save only the selected line in Order Confirmation

Right now, Save sends every line in the Time confirmation table to SAP, even lines that are not selected. After this change, Save sends only the line(s) you have selected.

## What changes
- Save sends only selected lines in the confirmation list.
- If nothing is selected, Save shows "Select at least one line to save" and sends nothing to SAP.
- The Save button stays greyed out until a line is selected, the same way Cancel Confirmation works now.
- Nothing else changes: the request layout, the SAP connection, the success check (every reply line must say TRUE), messages, refresh after save, Cancel Confirmation and Actual Data.

## Technical details
- `src/pages/OrderConfirmation.tsx` `handleSave`: filter `OPERATIONS` by `selectedLines` (same as `handleCancelConfirmations`), keeping the original order, before calling `buildMassCreatePayload`. Add `selectedLines.size === 0` to the Save button's `disabled` condition.
- `buildMassCreatePayload` and its builder stay unchanged.
- Add a test that a selected subset yields only those `CONFIRMATIONS` entries.
- Update the AGENTS.md rule on Mass Create ("sends every line") so it says "sends only the selected lines".
