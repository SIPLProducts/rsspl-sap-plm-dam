Plan:

1. Use the same Create Work Order payload shape on the Create Work Order screen
   - Update `src/pages/CreateWorkOrder.tsx` so the Save action builds the same SAP request body as API Settings.
   - Include the fields from your working payload: `AUFNR`, `AUART`, `KTEXT`, `PRIOK`, `INGPR`, `QMNUM`, `EQUNR`, `TPLNR`, `IWERK`, `VAPLZ`, `VAWRK`, `ILART`, `OPERATIONS`, and `COMPONENTS`.

2. Bind form fields to SAP payload fields correctly
   - Root fields:
     ```text
     Order Number -> AUFNR
     Order Type -> AUART
     Description -> KTEXT
     Priority -> PRIOK
     Planner Group -> INGPR
     Notification -> QMNUM
     Equipment -> EQUNR
     Functional Location -> TPLNR
     Planning Plant -> IWERK and VAWRK
     Work Center -> VAPLZ
     Maintenance Activity Type -> ILART
     ```
   - Operations:
     ```text
     Operation No -> ACTIVITY
     Operation Text -> LTXA1
     Activity -> LARNT
     Hours -> WORKHOURS
     Persons -> ANZZL
     Unit -> ARBEH
     Work Center -> ARBPL
     Planning Plant -> WERKS
     Control Key -> STEUS
     ```
   - Components:
     ```text
     Item -> ITEMNO
     Component -> MATNR
     Description -> MATXT
     Quantity -> MENGE
     Unit -> EINHEIT
     Type -> PRODUCTTYPE
     Storage Location -> LGORT
     Item Category -> ITEM_CAT
     ```

3. Add missing screen inputs needed by the payload
   - Add a Maintenance Activity Type input/select for `ILART`, defaulting to `YB1` for new orders.
   - Add/create defaults for operation control key `STEUS` as `YBM1` and component item category `ITEM_CAT` as `L`.
   - Update select dropdown options so values like `YBA1`, `1710`, and `910` can be selected/used instead of only demo values like `PM01`, `1000`, and `PG1`.

4. Send all operations and all components, not only the first row
   - Currently the screen sends only the first operation and first component.
   - Change it to map every operation row into `OPERATIONS[]` and every component row into `COMPONENTS[]`.
   - Keep using `normalizeCreateWorkOrderPayload` so the final payload is consistent with API Settings and preserves SAP fields.

5. Save the created order locally after SAP succeeds
   - Continue saving the created order in the app after SAP returns success.
   - Use the SAP-created order number from the response when available.

Technical details:

- Modify `src/pages/CreateWorkOrder.tsx` only.
- No backend/database changes are needed.
- The existing fixed helper in `src/lib/sapWorkOrderCreate.ts` will be reused.

Expected result:

- If you fill the Create Work Order screen with the same values from API Settings, clicking Save sends the same payload structure:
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
    "ILART": "YB1",
    "OPERATIONS": [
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
    ],
    "COMPONENTS": [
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
    ]
  }
  ```
- Create Work Order screen and API Settings will use matching request format for create work order.