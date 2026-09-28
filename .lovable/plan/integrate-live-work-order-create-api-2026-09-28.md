# Integrate live Work Order Create API

## Goal
Connect the existing **Create Work Order** Save action to the configured live SAP endpoint:

`POST /dam/workorder/order?sap-client=300`

Keep the current Work Order screen, Create/Change separation, navigation, and unrelated behavior unchanged.

## Implementation

1. **Use the active API configuration**
   - Resolve the active `Create Work Order` POST configuration at save time.
   - Continue using the shared SAP proxy, inherited SAP system credentials, middleware secret, headers, and CSRF flow.
   - Use the API configuration's body template as the payload source instead of embedding the supplied example values in the screen.

2. **Build the complete Create payload dynamically**
   - Preserve every configured top-level key: `AUFNR`, `AUART`, `KTEXT`, `PRIOK`, `QMNUM`, `TPLNR`, `EQUNR`, `INGPR`, `IWERK`, `ANLZU`, `GEWRK`, `VAPLZ`, `VAWRK`, `ILART`, `SWERK`, `GSTRP`, `GLTRP`, `KOSTL`, `BUKRS`, and `GSUZP`.
   - Map existing visible Work Order fields into their matching SAP keys, including dates in SAP `YYYYMMDD` format.
   - Build every `OPERATIONS` row from the existing Operations table while preserving configured fields not exposed by the current UI (`ARBPL`, `WERKS`, `STEUS`, `DAUNO`, `VSTTXT`, `RUECK`, `OFMNW`, and related values).
   - Build every `COMPONENTS` row from the existing Components table while preserving configured fields not exposed by the current UI (`ITEM_CAT`, `BDTER`, and related values).
   - Preserve SAP-compatible string and numeric types from the configured payload; do not inject example business values in code.

3. **Handle the SAP response dynamically**
   - Parse the complete response array without relying on row position or fixed message text.
   - Treat returned `STATUS`, `NUMBER`, and `MSGTXT` values as the source of success or failure.
   - Display SAP's returned save/error message, extract the created order number from the returned message when present, save the resulting order through the existing local list flow, and retain the current success navigation.

4. **Preserve existing behavior**
   - Do not alter the current form layout, fields, tabs, add/remove actions, Change Work Order flow, or other screens.
   - Keep retry and loading protections on Create.

## Verification

- Add focused tests for the exact supplied header, `OPERATIONS`, and `COMPONENTS` key structure.
- Verify visible form edits override only their corresponding configured values while hidden configured fields remain present.
- Verify multiple operation/component rows serialize correctly and dates are normalized.
- Verify the three-row success response, dynamic order-number extraction, and SAP failure responses.
- Run the existing test suite and type checks, confirm the preview build is clean, and exercise Create Work Order end-to-end with a mocked SAP response.

## Technical note

The active backend configuration is already named **Create Work Order**, uses POST, points to `/dam/workorder/order?sap-client=300`, and defines all 42 configured field paths. The current screen already calls that configuration, but its payload builder only applies the Description edit and otherwise retains the saved template. This change will make the full existing form drive the configured payload without changing the UI.
