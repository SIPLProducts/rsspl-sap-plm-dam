I’ll update the Work Order create flow so it uses your provided SAP payload and response format instead of the current mock create behavior.

Changes to implement:

1. Add Create Work Order SAP helper
- Create a dedicated helper for Create Work Order, similar to the existing change/update helpers.
- Use your exact sample request format:
```json
{
  "AUFNR": "%00000000001",
  "AUART": "YBA1",
  "KTEXT": "TEST",
  "PRIOK": "1",
  "INGPR": "910",
  "IWERK": "1710",
  "EQUNR": "10000039",
  "TPLNR": "PLAN",
  "QMNUM": "10000438",
  "VAPLZ": "RES-0100",
  "VAWRK": "1710",
  "ILART": "YB1",
  "OPERATIONS": [
    {
      "LARNT": "0110",
      "ARBPL": "RES-0100",
      "WERKS": "1710",
      "STEUS": "YBM1",
      "LTXA1": "testing"
    }
  ],
  "COMPONENTS": [
    {
      "MATNR": "SP001",
      "LGORT": "171A"
    }
  ]
}
```
- Parse this response format as success when `STATUS = TRUE`, `NUMBER = 200`, or the message contains `created successfully`:
```json
[
  {
    "MSGTXT": "Order number 4000659 created successfully",
    "NUMBER": "200",
    "STATUS": "TRUE"
  },
  {
    "MSGTXT": "BAPI control was ended",
    "NUMBER": "002",
    "STATUS": ""
  }
]
```

2. Update API Settings binding
- Add Create Work Order field mappings for:
  - AUFNR, AUART, KTEXT, PRIOK, INGPR, IWERK, EQUNR, TPLNR, QMNUM, VAPLZ, VAWRK, ILART
  - OPERATIONS fields: LARNT, ARBPL, WERKS, STEUS, LTXA1
  - COMPONENTS fields: MATNR, LGORT
- When editing/testing the Create Work Order API, auto-fill the Test API request body with your sample payload.
- Store the sample response preview in the Response tab.
- Ensure API Settings routes Create Work Order tests through the new Create Work Order helper, so the same normalization and success parsing is used everywhere.

3. Update Create Work Order page
- In create mode, replace the current mock success with a real SAP API call.
- Find the active API config named like `Create Work Order` / `Create Workorder` and method `POST`.
- Build the payload from the form fields:
  - Order Number → `AUFNR` (falls back to `%00000000001` if blank)
  - Order Type → `AUART`
  - Description → `KTEXT`
  - Priority → `PRIOK`
  - Planner Group → `INGPR`
  - Planning Plant → `IWERK`
  - Equipment → `EQUNR`
  - Functional Location → `TPLNR`
  - Notification → `QMNUM`
  - Work Center → `VAPLZ`
  - Planning Plant / plant → `VAWRK`
  - Default maintenance activity type → `ILART`
  - Operations table → `OPERATIONS`
  - Components table → `COMPONENTS`
- On successful response, extract the created order number from `MSGTXT` and save it into the local saved work orders list, then navigate back to Work Orders.
- If no active Create Work Order API config exists, show a clear toast telling the user to configure an active POST API named `Create Work Order`.

4. Keep Change Work Order untouched
- Existing edit/change Work Order behavior will continue to use the current `CHANGE` payload.
- Create mode and edit mode will use separate helpers and separate API configs to avoid mixing create and change calls.

Validation:
- Run TypeScript check after implementation.
- Confirm API Settings test body/response preview show the new Create Work Order sample.
- Confirm Create Work Order save uses SAP response message like `Order number 4000659 created successfully`.