Do I know what the issue is? Yes.

The Create Work Order API call now can send the exact payload and SAP returns success, but the Create Work Order screen is still rebuilt from its own form state/saved work order data. API Settings does not currently store the successful Create Work Order payload/response as the reusable template, and the Create Work Order screen does not reload that latest successful payload. So after navigation/refresh, old screen values can come back and overwrite the SAP-working values.

Plan:

1. Persist the successful Create Work Order API Settings payload
   - Add a dedicated local storage key for Create Work Order, similar to the existing stock lookup and change work order template behavior.
   - When API Settings sends a Create Work Order request successfully, save:
     - the exact normalized request payload
     - the raw SAP response
     - the created SAP order number extracted from the response, e.g. `4001184`

2. Make Create Work Order screen load the latest successful payload
   - On `/work-orders/create`, initialize the form from the saved successful Create Work Order payload first.
   - If no saved successful payload exists, use the SAP-working default payload you provided.
   - This will keep the screen fields bound to:
     ```json
     {
       "AUFNR": "%00000000001",
       "AUART": "YBA1",
       "KTEXT": "TEST MAINTENANCE ORDER VIA API",
       "PRIOK": "1",
       "INGPR": "910",
       "QMNUM": "10000438",
       "EQUNR": "10000039",
       "TPLNR": "PLAN",
       "IWERK": "1710",
       "VAPLZ": "RES-0100",
       "VAWRK": "1710",
       "ILART": "YB1"
     }
     ```

3. Bind operation/component rows directly from payload
   - Convert `OPERATIONS[]` from the saved/latest payload into the Operations table.
   - Convert `COMPONENTS[]` from the saved/latest payload into the Components table.
   - This prevents old values like `VAPLZ: "17101701"`, `ARBEH: "HR"`, `LARNT: "2"`, blank `QMNUM`, or blank `TPLNR` from coming back.

4. Save the exact payload and response from the Create Work Order screen too
   - When creation succeeds from the Create Work Order screen, save the same exact payload and SAP response to the template key.
   - Extract and store created order number from this response format:
     ```text
     Order %00000000001 saved with number 4001184
     ```

5. Show the SAP response on the Create Work Order screen after success
   - Add a small “Last SAP Response” section/card on the Create Work Order screen.
   - Display the latest response exactly like API Settings, including:
     ```json
     [
       { "MSGTXT": "Calculation executed", "NUMBER": "200", "STATUS": "TRUE" },
       { "MSGTXT": "Order %00000000001 saved with number 4001184", "NUMBER": "200", "STATUS": "TRUE" },
       { "MSGTXT": "BAPI control was ended", "NUMBER": "200", "STATUS": "TRUE" }
     ]
     ```

6. Avoid confusing auto-refresh behavior after create
   - After successful creation, save the newly created work order locally with order number `4001184`.
   - Navigate back to Work Orders as before, but keep the locally saved created order visible so it does not look like the screen reverted to old data.
   - The Work Orders lookup box will not overwrite the newly created local order.

Technical details:

- Modify:
  - `src/lib/sapWorkOrderCreate.ts`
  - `src/pages/SapIntegration.tsx`
  - `src/pages/CreateWorkOrder.tsx`
  - possibly `src/pages/WorkOrders.tsx` only if needed to improve the post-create display behavior
- No database/backend changes are required.
- The fix will make API Settings and Create Work Order share one Create Work Order payload/response template, so the screen uses exactly the same working request/response data instead of restoring old screen-only values.

<lov-actions>
<lov-open-history>View History</lov-open-history>
</lov-actions>

<lov-actions>
<lov-link url="https://docs.lovable.dev/tips-tricks/troubleshooting">Troubleshooting docs</lov-link>
</lov-actions>