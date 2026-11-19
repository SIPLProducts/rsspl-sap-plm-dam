# Send the Test API body exactly as typed for Mass Confirmations

## What's different from Postman
Postman sends your body as is: `ACTION: "MASS_CREATE"`, `ORDER`, and the `CONFIRMATIONS` list.

The app sees "Confirmation" in the API name and treats it like the older single-line confirmation API. Before sending, it rebuilds the body into the single-line layout (ORDER, OPERATION, ACT_WORK, ...). That drops `ACTION`, `ORDER` and `CONFIRMATIONS`, and fills in blanks. SAP then gets an empty order and operation and replies "ORDER and OPERATION are mandatory".

## Fix
- In Test API, only rebuild the body into the single-line layout when it really is a single-line confirmation body. If the body has an `ACTION` key or a list of rows (like `CONFIRMATIONS`), send it exactly as typed, the same as Postman.
- The single-line Order Confirmation test, the Order Confirmation screen, and all saved API settings stay unchanged.

## Technical details
- `src/pages/SapIntegration.tsx` Send Request branch for `isOrderConfirmationConfig`: wrap `normalizeOrderConfirmationPayload` in a guard. Skip it when the parsed body is an object with `ACTION` or with any array value.
- Small test in `src/lib/orderConfirmationMassFetch.test.ts` (or a new test file): the guard keeps a MASS_CREATE body byte-identical and still normalizes a flat single-line body.
