I found why final confirmation is failing: when `AUERU` is checked, the app is also sending `OFMNW_2: "3"`. SAP is returning:

```json
[{"MSGTXT":"Enter either remaining work or set the final confirmation indicator","NUMBER":"001","STATUS":"FALSE"}]
```

The successful request from the network log sends final confirmation as `AUERU: "X"` with `OFMNW_2: ""`. When `AUERU` is unchecked, `OFMNW_2: "3"` succeeds.

Plan to fix:

1. Update Order Confirmation payload rules
   - If **Final Confirmation** is ON, send:
     ```json
     "AUERU": "X",
     "OFMNW_2": ""
     ```
   - If **Final Confirmation** is OFF, allow remaining/actual work hours to be sent in `OFMNW_2`.
   - Keep all other payload fields exactly as already configured.

2. Update the Order Confirmation screen behavior
   - When the user turns on **Final Confirmation**, automatically clear the **Actual Work Hours** field before calling SAP.
   - Optionally disable the **Actual Work Hours** input while Final Confirmation is ON so the user cannot send both values together.
   - When Final Confirmation is OFF, re-enable Actual Work Hours.

3. Improve the error/success handling
   - Continue showing SAP’s exact `MSGTXT` when SAP returns an error or success.
   - On success, show exactly:
     `Confirmation of order 4000775 saved successfully`
   - Do not navigate away if SAP returns `STATUS: "FALSE"`.

Technical details:
- Files to update:
  - `src/lib/sapOrderConfirmation.ts`
  - `src/pages/OrderConfirmation.tsx`
- No database changes are needed.
- API Settings payload binding will remain the same, but the runtime create screen will enforce SAP’s rule: do not send remaining work hours together with final confirmation.