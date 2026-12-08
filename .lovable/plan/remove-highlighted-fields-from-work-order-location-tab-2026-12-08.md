# Remove highlighted fields from Work Order Location tab

The Additional Data fields (second image) were already removed in the last change. This plan covers the Location tab (first image), on the Create, Change and Display screens.

## What changes
- Location data box: remove Location, Room, Plant Section, Work center. Keep MaintPlant, ABC Indicator, Sort Field.
- Account assignment box: remove Asset, Business Area, Cost Center, WBS Element. Keep Company Code and CO Area. CO Area sat on the Cost Center line and was outside your red box, so it moves to its own line.

These fields are only hidden from the screen. What SAP receives stays the same.

## Technical details
- `src/components/work-orders/workOrderPresentation.ts`: drop those slots from `sap-location` and `sap-account`, and make CO Area (KOKRS) a standalone slot.
- Update `src/test/workOrderLocationLayout.test.ts` to match, then run it.
