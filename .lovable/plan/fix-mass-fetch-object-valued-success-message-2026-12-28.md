# Fix Mass Fetch object-valued success message

## Goal
Replace the `[object Object]` success popup in API Settings → Test API for Mass Fetch In Order Confirmation with a meaningful result, while preserving the response panel, Create Confirmation messages, and all SAP request behavior.

## Current state
- The screenshot shows a successful Mass Fetch response whose body is an array of operation objects. The response panel displays that JSON correctly.
- `getSapOrderConfirmationBusinessResult` currently uses `String(obj.MSGTXT || parsed || '')`; when `MSGTXT` is absent, stringifying the response array produces `[object Object],[object Object],...`.
- `formatOrderConfirmationSuccessMessage` returns that business message, and `SapIntegration.runTest` uses it for the success toast.
- The normal Create Order Confirmation flow uses the same helpers with a single confirmation reply and its existing `MSGTXT` success text. Mass Fetch has no single SAP message to display.

## Changes
1. Update the Order Confirmation business-result parser to read only scalar SAP message values from the actual SAP body, including the existing proxy-envelope test shape. When no message exists, return an empty message instead of stringifying an object or array.
2. Add a Mass Fetch-specific success message using the requested `ORDER`, for example `Order 210000000444 details fetched successfully`. Select it through the existing `isMassFetchRequest` detection in API Settings; keep the existing Create Confirmation formatter and SAP-provided messages unchanged.
3. Leave request bodies, `ZUSER_ID` injection, response JSON formatting, HTTP/business failure handling, other API types, and all screen mappings unchanged.

## Verification
- Add focused tests proving a multi-row Mass Fetch response produces no object-string message and that its success text contains the requested order number.
- Retain and run the existing Create Confirmation success and failure tests, including the proxy-envelope response case.
- Extend the API Settings Mass Fetch test with a successful response and assert the popup shows the order-based message and never `[object Object]`.
- Check API Settings → Test API in the browser with a stubbed multi-row Mass Fetch response, confirming the response panel still shows the JSON and the popup shows the meaningful message.
- Run the focused tests and review the build result. No database, backend function, or deployment change is part of this plan.
