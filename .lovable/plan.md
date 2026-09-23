# Update Display Work Center API

Replace only the Display Work Center integration with the supplied GET API while preserving the current Work Centres search, filters, charts, Create action, and Edit navigation.

## API configuration

- Update the existing **Display Work center** entry to use `GET` at `/dam/work_center/center?sap-client=300`.
- Keep the SAP host, credentials, and middleware inherited from the active global SAP System settings.
- Remove the old `DISPLAY` request body and root key because the new GET endpoint has no request payload.
- Remove the stale separate SAP client override so the supplied `sap-client=300` URL is used exactly once.
- Save the supplied response example and field descriptions in this API entry only; Create Work Center, Change Work Center, and all other APIs remain unchanged.

## Response handling

- Parse the returned array and preserve every top-level field and every field inside each `items` row, including empty strings and numeric zero values.
- Keep case-insensitive normalized values for the existing search, filters, charts, and edit link without replacing or discarding the original SAP response fields.
- Treat malformed responses and non-success HTTP responses as errors, retaining the existing inline error and Retry behavior.

## Work Centres table

- Build the main columns dynamically from the union of top-level keys returned by SAP, in first-seen response order, excluding only the nested `items` object from the top-level cells.
- Show user-facing descriptions from the supplied reference for known fields, with a readable generated label for any new SAP field so future fields are never skipped.
- Render every capacity row in an expandable nested section for its work center, with dynamic columns from all keys present across `items` and the supplied descriptions for KAPART, WERKS, PLANR, MEINS, NGRAD, AZNOR, PAUSE, KALID, VERSA, KAPTER, BEGDA, ENDDA, FORK1, FORK2, FORK3, FORKN, KTEXT, KOSTL, KOKRS, and LSTAR.
- Preserve the clickable Work Center value and Edit action using `ARBPL` and `WERKS` from the live row.
- Keep horizontal scrolling within the existing table area so all dynamic columns remain accessible without changing the page layout.

## Search behavior

- Since the supplied GET contract has no ARBPL/WERKS request parameters, the Search button will call the GET endpoint without a body and apply the entered Work Center and Plant values to the returned live rows.
- Keep the existing search-first behavior: no request until Search is clicked, and require at least one of the two current inputs.

## Verification

- Add focused tests for GET-without-body behavior, response-order column discovery, nested capacity fields, empty values, numeric values, labels, and malformed/error responses.
- Verify in the preview that Search loads the supplied response shape, all header and capacity values are visible, filters/charts still use live data, and Work Center/Edit navigation still works.
