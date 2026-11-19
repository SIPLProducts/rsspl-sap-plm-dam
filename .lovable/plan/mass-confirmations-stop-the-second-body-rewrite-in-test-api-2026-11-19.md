# Mass Confirmations: stop the second body rewrite in Test API

## What I found
The last fix removed only one of two rewrites. After that check, Test API still sends the body through the regular Order Confirmation sender. That sender rebuilds the body into the single-line layout again, so `ACTION`, `ORDER` and `CONFIRMATIONS` are still dropped before SAP gets it. That's why you still see "ORDER and OPERATION are mandatory".

Your screenshot is also from the live site, which hasn't had any of these fixes yet. It needs publishing after this change.

## Fix
- In Test API, when the body is not a single-line confirmation (it has `ACTION` or a list such as `CONFIRMATIONS`), send it through the plain sender. That sender passes the body to SAP exactly as typed, like Postman.
- Showing SAP's reply (success or error message) stays the same.
- Single-line Order Confirmation tests, the Order Confirmation screen and saved API settings are unchanged.

## Technical details
- `src/pages/SapIntegration.tsx`: change the `callOrderConfirmation` branch condition to `isOrderConfirmationConfig(editingConfig) && isSingleLineOrderConfirmationBody(proxyPayload.body) && [POST/PUT/PATCH]`. Otherwise it falls through to the existing generic proxy call, which forwards `proxyPayload.body` unchanged.
- Also guard the success-template save (`ORDER_CONFIRMATION_TEMPLATE_KEY`) with the same check, so a MASS_CREATE body never overwrites the single-line template used by the Order Confirmation screen.
- Check: run the existing guard test, then use a mocked fetch to confirm the body sent for MASS_CREATE still contains ACTION, ORDER and CONFIRMATIONS.
