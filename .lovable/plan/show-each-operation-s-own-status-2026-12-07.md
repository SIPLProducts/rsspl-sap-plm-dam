# Show each operation's own Status

The new Status column currently shows the order's overall status on every row. SAP actually sends a separate status for each operation, and in your sample some operations are "Confirmed" while others are "Partially Confirmed". The app currently throws that per-operation status away.

## What changes
- Each row's Status uses that operation's own SAP status: green "Confirmed" (CNF) or amber "Partially Confirmed" (PCNF).
- Only if SAP sends no status for an operation does it fall back to the order's status.
- The top order bar, Save, Cancel Confirmation, Actual Data and everything sent to SAP stay the same.

## Technical details
- `src/lib/sapOrderConfirmation.ts` `parseMassFetchResponse`: copy each row's `HEADER_DATA.SYSTEM_STATUS` onto that line as `LINE_SYSTEM_STATUS`. It is not one of the shown column keys, and the Mass Create/Cancel builders only use template keys, so payloads are unchanged.
- `src/pages/OrderConfirmation.tsx` `lineStatusCell`: use `op.LINE_SYSTEM_STATUS || op.SYSTEM_STATUS || orderDetails.SYSTEM_STATUS`.
- Add a test using the sample reply: lines 0010 and 0020 differ (CNF vs PCNF), and the Mass Create body has no `LINE_SYSTEM_STATUS`.
