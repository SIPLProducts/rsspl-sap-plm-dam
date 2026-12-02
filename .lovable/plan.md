# Add Status field to Order Confirmation "Order" section

## What you will see
- A new read-only **Status** field in the "Order" box (next to Order Number / Confirmation Number / Operation).
- If SAP's SYSTEM_STATUS contains **CNF** -> shows "Confirmed" with a green dot/badge.
- If it contains **PCNF** -> shows "Partially Confirmed" with an amber dot/badge.
- Otherwise the field stays blank (no dummy value).
- The existing status text in the order bar (e.g. "JBFI REL CNF MCNF ORSP") stays as it is.

## Technical details
- New helper `orderConfirmationStatus(systemStatus)` in `src/lib/orderConfirmationStatus.ts`: splits SYSTEM_STATUS into whole words, so CNF is not confused with PCNF or MCNF. If both CNF and PCNF appear, CNF (Confirmed) wins.
- Render it in `src/pages/OrderConfirmation.tsx` inside the Order section as a display-only field, using the existing theme colors (green = primary/success token, amber = warning token).
- Not added to any SAP request; Save/Cancel Confirmation payloads unchanged.
- Small test: "JBFI REL CNF MCNF ORSP" -> Confirmed; "PCNF JBFI TECO MCNF" -> Partially Confirmed; "REL" -> blank.
