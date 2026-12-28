# Work Order four-digit display serials

## Goal
Show read-only serial numbers in the Work Order Operations and Component tabs as **0010, 0020, 0030, 0040…**, starting with **0010**, while preserving all existing SAP identifiers and request behavior.

## Current state
- `workOrderRowSerial(index)` in `src/pages/CreateWorkOrder.tsx` currently returns `10, 20, 30…`.
- The shared Operations and Component tables use that helper only for their read-only visible serial cells.
- SAP operation and component identifiers already use separate four-digit values and must not be replaced by the display sequence.
- `src/test/workOrderRowSerials.test.ts` currently expects the old unpadded display values.

## Changes
1. Update `workOrderRowSerial(index)` to format `(index + 1) * 10` as a four-digit string using leading zeroes.
2. Leave row addition, deletion, ordering, SAP identifier allocation, Create/Change payload builders, validations and API mappings unchanged.
3. Update the focused serial-number tests to expect `0010, 0020, 0030, 0040`, including renumbering after a middle row is removed.
4. Retain the test proving that original SAP identifiers such as `0070` and `0090` remain unchanged in Create requests even when the visible sequence differs.

## Verification
- Run the focused Work Order serial-number and related payload tests.
- Check Operations and Components in Create, Change and Display modes, confirming the first row is `0010` and later rows increase by ten with four digits.
- Confirm removing a middle row produces consecutive display values without changing surviving SAP identifiers.
- Check the resulting build status and confirm no API request or database change is introduced.
