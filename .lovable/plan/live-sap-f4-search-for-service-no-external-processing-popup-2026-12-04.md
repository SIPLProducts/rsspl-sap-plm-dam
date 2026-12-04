# Live SAP F4 search for Service No. (External Processing popup)

## What changes
- A small search button appears beside each **Service No.** box in the Services table of the External Processing popup (Work Order Create/Change), like Material Group and Purchasing Group.
- Clicking it lists Service Numbers read live from the SAP F4 API's `asnum` list (e.g. `000000000000000001 – Laptop servicing`). No built-in values; blank SAP rows are skipped.
- Picking one fills that row's Service No. and then runs the existing service lookup (same as pressing Enter), so Short Text, Unit, price etc. fill as today.
- Manual typing still works; the button is hidden in Display (read-only) mode.
- The chosen value goes to SAP through the existing `SERVICES[].SRVPOS` mapping; nothing else in the request changes.

## Technical details
- `SapF4PickerButton`: add `'asnum'` to the field union, route it through `fetchWorkOrderF4Options` (shared cached F4 response, 120 s timeout), label "Service number".
- `OperationExternalDialog.tsx`: render the picker in the SRVPOS cell when not read-only; on select set `SRVPOS` for row i, then call `lookupService(i)` with the new value.
- Test `src/lib/sapWorkOrderAsnumF4.test.ts`: `normalizeWorkOrderF4Options(body,'asnum')` returns the two sample values and skips blanks.
- Update the Work Order F4 rule in `src/lib/AGENTS.md` to include ASNUM.
