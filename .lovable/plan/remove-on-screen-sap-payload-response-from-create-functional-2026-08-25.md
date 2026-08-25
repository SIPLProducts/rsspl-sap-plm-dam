# Remove on-screen SAP payload/response from Create Functional Location

Hide the request payload and raw SAP response from the Create Functional Location UI while keeping the dynamic API call and ensuring the request/response are still visible in the browser's Inspect → Network tab.

## Current state (verified)

- `src/pages/CreateFunctionalLocation.tsx` maintains a `sapResult` state and renders a card after save that shows:
  - HTTP status, NUMBER, STATUS
  - Request payload JSON
  - Raw SAP response JSON
  - Dismiss and "Back to list" buttons
- The API call still goes through `callCreateFunctionalLocation` / `callChangeFunctionalLocation` and the middleware proxy, so the payload and response are already visible in the browser Network tab.

## What will change

1. **Remove response state**
   - Delete the `sapResult` state and its type declaration.
   - Remove all `setSapResult(...)` calls from `handleSave`.

2. **Simplify save feedback**
   - Keep `toast.success` / `toast.error` to inform the user of the outcome only.
   - On success, keep the form on screen so the user can review entered data or continue working; no automatic navigation or "Back to list" button.

3. **Remove response card from JSX**
   - Delete the entire `sapResult && (...)` card block that renders HTTP status, NUMBER, STATUS, request payload, and raw response.

4. **Preserve dynamic API handling**
   - Keep the `handleSave` logic, configuration lookup, payload construction, and the call to `callCreateFunctionalLocation` / `callChangeFunctionalLocation` exactly as-is.
   - The middleware request and SAP response will continue to be inspectable in the browser's Network tab.

## Notes

- Only `src/pages/CreateFunctionalLocation.tsx` is touched.
- No changes to API Settings, SAP configurations, middleware, or other screens.
- Edit mode (Change Functional Location) shares the same screen; the response panel will also be removed there.
