Plan:

1. Fix the Create Work Order screen defaults so it matches the working API Settings payload
   - Update `src/pages/CreateWorkOrder.tsx` so a new Create Work Order form starts with the SAP-valid values from your successful payload where the user has not entered anything:
     - `AUFNR`: `%00000000001`
     - `AUART`: `YBA1`
     - `KTEXT`: `TEST MAINTENANCE ORDER VIA API`
     - `PRIOK`: `1`
     - `INGPR`: `910`
     - `QMNUM`: `10000438`
     - `EQUNR`: `10000039`
     - `TPLNR`: `PLAN`
     - `IWERK`: `1710`
     - `VAPLZ`: `RES-0100`
     - `VAWRK`: `1710`
     - `ILART`: `YB1`
   - This prevents the screen from sending invalid values like `VAPLZ: "17101701"`, which is the error shown in your screenshot: `Work center 17101701 does not exist in plant 1710`.

2. Pre-fill Operations with the SAP-working operation row
   - For new work orders, initialize the Operations table with:
     ```json
     {
       "STEUS": "YBM1",
       "ARBPL": "RES-0100",
       "WERKS": "1710",
       "LTXA1": "INSPECTION OPERATION",
       "ANZZL": "1",
       "ARBEH": "H",
       "WORKHOURS": "1",
       "ACTIVITY": "10",
       "LARNT": "11"
     }
     ```
   - Keep UI mapping so user edits still update the final payload.

3. Pre-fill Components with the SAP-working component row
   - For new work orders, initialize the Components table with:
     ```json
     {
       "ITEMNO": "0010",
       "MATNR": "SP001",
       "LGORT": "171A",
       "PRODUCTTYPE": "",
       "ITEM_CAT": "L",
       "MENGE": "1",
       "EINHEIT": "EA",
       "MATXT": "TEST COMPONENT"
     }
     ```
   - This ensures the screen sends the same component data that works in API Settings instead of sending an empty `COMPONENTS: []` array.

4. Make the payload builder preserve exact SAP values from the screen
   - Keep `normalizeCreateWorkOrderPayload` but adjust the Create Work Order screen mapping so it sends:
     - Operation `ACTIVITY` as `10` instead of stripping/padding incorrectly.
     - Operation unit as `H`, not `HR`.
     - Work center as `RES-0100` unless the user changes it.
     - Storage location as `171A` when component row is present.

5. Fix success detection for your actual SAP response
   - Update `src/lib/sapWorkOrderCreate.ts` to treat this response as successful:
     ```json
     [
       { "MSGTXT": "Calculation executed", "NUMBER": "200", "STATUS": "TRUE" },
       { "MSGTXT": "Order %00000000001 saved with number 4001183", "NUMBER": "200", "STATUS": "TRUE" },
       { "MSGTXT": "BAPI control was ended", "NUMBER": "200", "STATUS": "TRUE" }
     ]
     ```
   - Extract created order number `4001183` from `Order %00000000001 saved with number 4001183`.
   - Show the real SAP success message in the toast and save the created work order locally with order number `4001183`.

6. Add temporary request logging for easier verification
   - Add a clear console log before sending from Create Work Order:
     ```text
     Create Work Order SAP payload: {...}
     ```
   - This will let us confirm the screen sends the same JSON as API Settings if you test again.

Technical details:

- Files to modify:
  - `src/pages/CreateWorkOrder.tsx`
  - `src/lib/sapWorkOrderCreate.ts`
- No backend/database changes are needed.
- The root cause is not the API Settings request. API Settings works. The Create Work Order screen is currently sending different values from the form, especially invalid work center `17101701`, missing component rows, empty notification/location in the user's last request, and a success parser that only checks the first response row.