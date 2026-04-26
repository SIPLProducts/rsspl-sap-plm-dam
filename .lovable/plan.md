The payload is not staying because the API Settings test logic is also detecting your `Create Work Order` API as a generic Work Order lookup API. After you click **Send Request**, it normalizes your create payload into the lookup format, which is why it changes/refreshes to an old/simple body like:
```json
{"order":"%00000000001"}
```

I’ll fix the routing so Create Work Order always keeps and sends your full payload.

Changes to implement:

1. Stop Create Work Order from matching Work Order Lookup
- Update the Work Order lookup matcher so it only matches true lookup/display/get APIs.
- Exclude APIs whose names include `Create`, `Change`, `Update`, `Add`, `Edit`, or `Modify`.
- This prevents `Create Work Order` from being treated as a lookup API.

2. Make API Settings test normalization mutually exclusive
- In `SapIntegration.tsx`, change the request-body normalization chain so only one feature normalizer runs.
- `Create Work Order` will run first and will not then fall through into Work Order Lookup normalization.
- Your request body will remain:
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

3. Make API call selection mutually exclusive
- Ensure `Create Work Order` calls `callCreateWorkOrder` only.
- Ensure Work Order Lookup calls `callWorkOrderLookup` only for actual lookup/display/get configs.

4. Keep response handling correct
- Continue parsing SAP create responses such as:
```json
[
  {
    "MSGTXT": "Order number 4000659 created successfully",
    "NUMBER": "200",
    "STATUS": "TRUE"
  }
]
```
- Keep SAP business errors visible, like the current activity type error, without changing your request body.

Validation:
- Run TypeScript check.
- Confirm clicking **Send Request** no longer converts the payload to `{ "order": ... }`.
- Confirm Create Work Order API Settings uses the full create payload and Create Work Order screen uses the same format.