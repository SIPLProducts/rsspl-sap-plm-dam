# Fix the empty "SAP Error (200)" message on Change Work Order Save

## What is happening
SAP answered the Save (status 200) but marked it as failed. The app only looks for SAP's reason in a few reply fields (MSGTXT / error / message). When SAP puts its reason anywhere else (for example MESSAGE, a TYPE "E" row, or a nested RETURN / MESSAGES list), the app finds nothing and shows only "SAP Error (200)". So the real reason SAP rejected this PM03 order is hidden.

For a PM03 (external) operation SAP usually needs external data such as Material Group, Purchasing Group, Purch. Org. and Cost Element / G/L Account from the Services popup — that is the most likely reason, but it must be confirmed from SAP's actual message.

## What will change
1. Save failure messages show SAP's real text: also read MESSAGE, MSG, MSGTX, TEXT, and messages inside nested RETURN / MESSAGES / ERRORS lists; treat TYPE "E"/"A" rows as failures. Several messages are joined into one readable line.
2. If SAP still gives no text, show "SAP rejected the change but gave no reason" plus the SAP reply code instead of a bare "SAP Error (200)", and log the raw reply to the browser console for diagnosis.
3. Same improvement for Create Work Order, which uses the same pattern.
4. Nothing sent to SAP changes; success rules, payloads, mappings and readback checks stay as they are.

After this, pressing Save again will show SAP's actual reason (e.g. missing Material Group for PM03), and we fix that specific cause next.

## Technical details
- `getSapWorkOrderBusinessResult` in `src/lib/sapWorkOrderChange.ts`: broaden message keys case-insensitively, flatten nested arrays, detect TYPE E/A.
- `getSapCreateWorkOrderBusinessResult`: same message extraction helper.
- `describeChangeWorkOrderFailure` and the Create toast in `CreateWorkOrder.tsx`: new fallback text; `console.warn` the raw body.
- Add a test with replies using MESSAGE, nested RETURN and TYPE "E".
