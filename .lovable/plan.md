# Fix Order Confirmation Fetch (SAP error page instead of line items)

## Root cause
Comparing the three requests to the same SAP address (`POST /dam/iw41/confirmation?sap-client=300`):

| Where | Body sent | Result |
|---|---|---|
| Postman | `{"ACTION":"FETCH","ORDER":"210000000315"}` | 200, line items |
| API Settings > Test | `{"ORDER":"210000000316"}` | 200, line items |
| Order Confirmation screen | `{"ORDER":"...","ACTION":"MASS_FETCH"}` | SAP HTML error page |

Your saved "Mass Fetch In Order Confirmation" setup has no ACTION field. When the template has none, the app adds `ACTION: "MASS_FETCH"` itself. SAP doesn't recognise that value, so it returns its HTML error page. That page is what you see on the right of the screen.

## Fix
- Send the saved request body exactly as configured, with only ORDER replaced by the number you type. Don't add a made-up ACTION. If an ACTION is configured (for example FETCH, as in Postman), send it unchanged.
- Keep identifying the setup the same way: ACTION=MASS_FETCH in the template, or a POST to `/dam/iw41/confirmation` whose name contains "Mass Fetch". Also accept ACTION=FETCH on that address.
- If SAP returns an HTML page or a reply that isn't JSON, show a short readable message ("SAP returned an error page for order X") instead of the raw page.
- Nothing else changes: the reply mapping, table, row selection, the Confirm request and the other APIs stay as they are.

## Technical details
- `src/lib/sapOrderConfirmation.ts`: `buildMassFetchPayload` returns `{...template, ORDER}`, with no default ACTION. `pickMassFetchConfig` also matches `ACTION === 'FETCH'` on the confirmation address.
- `src/pages/OrderConfirmation.tsx`: detect a non-JSON or HTML reply (string starting with `<`) and show a short error message.
- Update `src/lib/orderConfirmationMassFetch.test.ts`: the payload has no ACTION when the template has none, and keeps `ACTION: FETCH` when configured.
