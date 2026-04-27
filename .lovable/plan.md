Plan:

1. Stop replacing your typed Create Work Order payload with old/sample values
   - The current Create Work Order normalizer fills missing fields from `CREATE_WORK_ORDER_SAMPLE_PAYLOAD`.
   - It also rebuilds `OPERATIONS` and `COMPONENTS` using only a small fixed list of fields, so fields like `ACTIVITY`, `ANZZL`, `ARBEH`, `WORKHOURS`, `ITEMNO`, `ITEM_CAT`, `MENGE`, `EINHEIT`, and `MATXT` can be dropped.
   - Update it so the JSON you paste in API Settings is preserved and sent.

2. Preserve all operation and component fields from the request body
   - Keep the full object for every item in `OPERATIONS` and `COMPONENTS`.
   - Trim string values but do not remove unknown SAP fields.
   - Only use sample defaults when there is no request body at all, not when you typed a new payload.

3. Make Send Request use the parsed textarea payload as the source of truth
   - In `src/pages/SapIntegration.tsx`, continue parsing the Request Body textarea when clicking Send Request.
   - After normalization, show the exact payload that will be sent so you can confirm it includes your new data before checking the SAP response.

4. Improve Create Work Order success/error messaging
   - Use the `displayMessage` returned from the Create Work Order helper where available.
   - If SAP returns a BAPI error like `Enter an activity number`, show that clearly instead of only showing a generic error.

Technical details:

- Modify `src/lib/sapWorkOrderCreate.ts`:
  - Change `normalizeCreateWorkOrderPayload` to preserve all root fields from the pasted JSON.
  - Preserve all keys inside `OPERATIONS[]` and `COMPONENTS[]` instead of reconstructing them with a limited schema.
  - Include common fields from your payload such as:
    ```text
    OPERATIONS[].ACTIVITY
    OPERATIONS[].ANZZL
    OPERATIONS[].ARBEH
    OPERATIONS[].WORKHOURS
    COMPONENTS[].ITEMNO
    COMPONENTS[].PRODUCTTYPE
    COMPONENTS[].ITEM_CAT
    COMPONENTS[].MENGE
    COMPONENTS[].EINHEIT
    COMPONENTS[].MATXT
    ```

- Modify `src/pages/SapIntegration.tsx`:
  - Keep `parseRequestJson(testRequestBody)` as the source for Send Request.
  - Ensure the Create Work Order branch does not silently fall back to the old sample payload when your textarea has valid JSON.

Expected result:

- When you paste this payload and click Send Request, the app sends that same payload to SAP:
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
    "OPERATIONS": [{ "ACTIVITY": "10", "STEUS": "YBM1", "ARBPL": "RES-0100", "WERKS": "1710" }],
    "COMPONENTS": [{ "ITEMNO": "0010", "MATNR": "SP001", "LGORT": "171A" }]
  }
  ```
- The request body will not refresh back to the old sample values after clicking Send Request.
- SAP should no longer complain about missing activity number if `ACTIVITY` is present in your pasted operation row.