I’ll add the Order Confirmation API binding using your exact request and response format.

Implementation plan:

1. Add a shared Order Confirmation SAP helper
   - Create a reusable helper similar to the existing Change Work Order helper.
   - Define the exact sample request payload:
     ```json
     {
       "AUFNRD": "4000775",
       "RUECK": "2256",
       "VORNR": "0010",
       "AUERU": "X",
       "LEKNW": "",
       "BEMOT": "",
       "AUSOR": "",
       "OFMNW_2": "",
       "OFMNU": "H",
       "IDAUR": "",
       "IDAUE": "H",
       "PEDD": "",
       "PEDZ": "",
       "ISDD": "2025-04-13",
       "IEDD": "2025-04-13",
       "ISDZ": "",
       "IEDZ": "",
       "GRUND": "",
       "LTXA1": "Replaced pump seal"
     }
     ```
   - Parse the exact response array and show `Confirmation of order 4000775 saved successfully` when SAP returns:
     ```json
     [
       {
         "MSGTXT": "Confirmation of order 4000775 saved successfully",
         "NUMBER": "200",
         "STATUS": "TRUE"
       }
     ]
     ```

2. Bind it in API Settings
   - Add detection for configs named like `Order Confirmation`, `Create Order Confirmation`, or `Confirm Order`.
   - Add a default API configuration with field mappings for all payload keys: `AUFNRD`, `RUECK`, `VORNR`, `AUERU`, `LEKNW`, `BEMOT`, `AUSOR`, `OFMNW_2`, `OFMNU`, `IDAUR`, `IDAUE`, `PEDD`, `PEDZ`, `ISDD`, `IEDD`, `ISDZ`, `IEDZ`, `GRUND`, `LTXA1`.
   - When testing this API from API Settings, prefill the request body with your exact sample payload.
   - Show the exact response body/message from SAP in the test response and toast.

3. Update the Order Confirmation create screen
   - Replace the current mock-only confirmation save with a real API call.
   - Add form state so the screen fills and sends the exact payload fields.
   - Map visible screen fields to the payload:
     - Order Number -> `AUFNRD`
     - Operation -> `VORNR`
     - Posting Date / dates -> `ISDD`, `IEDD`
     - Actual Work Hours -> `OFMNW_2`
     - Activity Type / reason text fields as applicable
     - Final Confirmation switch -> `AUERU` as `X` when enabled
     - Confirmation text -> `LTXA1`
   - Include additional fields needed for the exact payload, especially `RUECK`, `OFMNU`, and `IDAUE`.
   - On success, show `MSGTXT` exactly, e.g. `Confirmation of order 4000775 saved successfully`.

4. Keep the working payload reusable
   - Store the successful Order Confirmation payload template locally, like Change Work Order does, so future confirmations keep the same SAP field structure.
   - If SAP returns an empty successful body, fallback to: `Confirmation of order <AUFNRD> saved successfully`.

Technical details:
- Files to update:
  - `src/lib/sapOrderConfirmation.ts` new shared helper
  - `src/pages/SapIntegration.tsx` API Settings binding and test flow
  - `src/pages/OrderConfirmation.tsx` real create/confirm API screen
- The request will use the existing SAP proxy/config system and the active API configuration from API Settings.
- No database schema changes are needed.