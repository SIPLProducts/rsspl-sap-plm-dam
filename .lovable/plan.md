# Rename "Operation Qty" to "Requirement Qty" in the Component popup

## Change
- In the External Processing popup opened from the Components tab, the label "Operation Qty" becomes "Requirement Qty".
- The Operations popup keeps "Operation Qty".
- Box values, unit box and everything sent to SAP stay unchanged.

## Technical details
- `OperationExternalDialog.tsx`: label `hideServices ? 'Requirement Qty' : 'Operation Qty'` (the flag is passed only by the Component dialog).
