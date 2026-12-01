# Order Type dropdown on Create Work Order

## What changes
Replace the typed Order Type box on Create Work Order with a dropdown (same style as the Priority dropdown next to it), placeholder "Select order type". Options show code and description:

- ZM01 - RSPL-Corrective Maintenance Order
- ZM02 - RSPL-Breakdown Maintenance Order
- ZM03 - RSPL-Preventive Maintenance Order
- ZM04 - RSPL-Calibration Maintenance Order
- ZM05 - RSPL-Planned Shutdown Maintenance Order
- ZM06 - RSPL-Condition Based Maintenance Order
- ZM07 - RSPL-Refurbishment Order

The old suggestions (YBA1, PM01-PM03) are removed.

## What stays the same
- Only the code (e.g. ZM01) is sent to SAP as AUART, exactly as today.
- Order Type stays required with the same validation; it starts empty.
- If a prefilled value (e.g. from Convert to Work Order) isn't in the list, it is still shown as an extra option so nothing is lost.
- Change and Display screens are unchanged.

## Technical details
- `src/lib/workOrderOrderTypes.ts`: exported `WORK_ORDER_ORDER_TYPES` list.
- `CreateWorkOrder.tsx` AUART branch: shadcn `Select` replacing Input+datalist; keep id for the label.
- Small test asserting the 7 codes/descriptions; save the list to project memory.
