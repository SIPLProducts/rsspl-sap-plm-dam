# Remove SAP response/payload display from Create/Change Functional Location

Hide the request payload and raw SAP response from the `Create Functional Location` / `Change Functional Location` screen while keeping the dynamic API call and ensuring the request/response remain visible in the browser's Inspect → Network tab.

## Current state (verified)

- `src/pages/CreateFunctionalLocation.tsx` renders a shared form for both create and edit modes.
- In edit mode, an `sapResult` state card is shown after save with:
  - HTTP status, NUMBER, and STATUS
  - Raw SAP response JSON
  - A "Back to list" button
- The create path only uses toast feedback and leaves the form on screen.
- The API call still goes through `callCreateFunctionalLocation` / `callChangeFunctionalLocation` and the middleware proxy, so the payload and response are already visible in the browser Network tab.

## What will change

1. **Remove response state**
   - Delete the `sapResult` state and its type declaration from `CreateFunctionalLocation.tsx`.
   - Remove the `setSapResult(...)` call inside `handleSave`.

2. **Simplify save feedback**
   - Keep `toast.success` / `toast.error` to inform the user of the outcome.
   - Keep the form on screen after save so the user can continue working; no auto navigation.

3. **Remove response card from JSX**
   - Delete the entire `isEditMode && sapResult && (...)` SAP Response card block.

4. **Preserve dynamic API handling**
   - Keep the `handleSave` logic, configuration lookup, payload construction, and the calls to `callCreateFunctionalLocation` / `callChangeFunctionalLocation` exactly as-is.
   - The middleware request and SAP response will continue to be inspectable in the browser's Network tab.

## Notes

- Only `src/pages/CreateFunctionalLocation.tsx` is touched.
- No changes to API Settings, SAP configurations, middleware, or other screens.
- This applies to both create and edit modes because they share the same screen component.
