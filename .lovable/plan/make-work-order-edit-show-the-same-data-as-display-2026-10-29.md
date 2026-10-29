# Make Work Order Edit show the same data as Display

## Goal
For the same Work Order Number, every field on Edit (HeaderData, Operations, Components, Additional, Location, Control) shows exactly the value Display shows. Saving, the change request sent to SAP, and Release/Completion actions stay unchanged.

## What is known
- Edit and Display use the same screen and load the order through the same SAP detail read.
- Display values come from the live SAP row. On Edit, some fields are filled from the Change API's saved template first and only fall back to the live row afterwards. So template sample values or blanks can replace the live SAP value.
- Edit may also start from the list row passed when opening it, while Display opened by number does not. That can show stale list values.
- The exact fields that differ have not been confirmed yet. Step 1 confirms them.

## Steps
1. **Confirm the differences.** Open one order (for example 210000000280) in both Edit and Display in the preview. List every field whose value differs and find where each Edit value comes from.
2. **Use one value source for both screens.** Every field reads in this order: the live SAP detail row for the selected number, then the configured value. A Change template value replaces the live value only if the user edited that field. Display already works this way.
3. **Ignore stale list data.** When the order is loaded by number, the fresh SAP detail replaces the list row data passed in when the screen opened. This applies to the header, Operations and Components.
4. **Use the same formatting.** Dates, numbers and free-text fields (GEWRK, units) show the same way on both screens.
5. **Keep save behavior.** The Change request still starts from the configured PUT template and adds only the values the user actually edited. Untouched fields send what they send today.

## Technical details
- File: `src/pages/CreateWorkOrder.tsx`, which covers detail hydration (`configuredPayload`, `liveSource`, `sapSlotControl`, `headerBindings`) and the Operations/Components row values.
- Displayed values come from the live SAP response (`liveDetails`) plus user edits. `configuredPayload` stays the request template.
- Add `src/test/WorkOrderEditDisplayParity.test.ts`. Given one sample SAP detail response and a Change template with different sample values, the test checks that the Edit and Display values match the SAP response, and that an edited field still overrides.
- No changes to API configs, request bodies, transports or other screens.
