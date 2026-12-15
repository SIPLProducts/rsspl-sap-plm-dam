# Technical Completion reference date and time

## Popup behavior
- Replace the current immediate Technical Completion confirmation on the Work Orders screen with an app-style dialog for the selected order.
- Show the selected Work Order and its SAP Notification Number for context.
- Add editable **Reference Date** and **Reference Time** controls, defaulting to the current local system date and time each time the dialog opens.
- Reuse the existing SAP calendar/time controls and validation: date as `yyyyMMdd`, time as `HHmmss`.
- Keep Cancel non-destructive. Confirm only with a selected order, its returned notification number, and a valid date/time; prevent duplicate submissions while the request is running.

## API request
- Extend the existing Technical Completion PUT builder and caller to send:

```json
{
  "TECHCOMPLETED": {
    "AUFNR": "<selected work order>",
    "TECO_REF_DATE": "<chosen reference date>",
    "TECO_REF_TIME": "<chosen reference time>",
    "QMNUM": "<selected work order's notification number>"
  }
}
```

- Read `AUFNR` and `QMNUM` dynamically from the selected SAP work-order row; never retain the sample identifiers from the saved body template.
- Overlay all four values case-insensitively on configured keys and add any missing required keys under `TECHCOMPLETED`, while preserving unrelated configured fields.
- Reject missing identifiers or invalid date/time before any SAP request is sent.
- Preserve the existing active-API selection, endpoint, SAP environment, proxy and CSRF behavior, business-response handling, SAP message display, list refresh, and every other work-order action.

## Technical approach
- Update `src/lib/sapWorkOrderTechComplete.ts` and its callers with a single typed completion input containing order, notification, reference date and reference time.
- Update `src/pages/WorkOrders.tsx` to resolve the complete selected row, manage the dialog, and pass the confirmed values to the existing action.
- Reuse `NotificationCompleteReferenceFields`, `currentCompleteReference`, and `isValidCompleteReference` without changing Notification behavior.

## Verification
- Extend `src/test/sapWorkOrderTechComplete.test.ts` for the exact four-field payload, template-sample replacement, missing-key creation, key casing, and validation failures.
- Add a focused UI test proving opening defaults the current date/time, edits are submitted, Cancel sends nothing, and a missing notification blocks the write.
- Run related Work Order action tests and check the preview build.
- In a controlled browser run with the SAP route intercepted, confirm the popup values and exact outgoing PUT body, existing result/refresh behavior, and no duplicate request. No live SAP write will be made during verification.
