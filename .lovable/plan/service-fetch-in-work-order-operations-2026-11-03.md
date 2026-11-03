# Service Fetch in Work Order Operations

The fields SAP returns (Service No., Short Text, Quantity, Unit, Gross Price, Currency, Net Value, Tax Tariff Code, Cost Element) belong to the **Services** table. That table is inside the External Processing popup, which opens when you press Enter in an operation's Ctrl key box. The Components tab has none of these fields. So the lookup will fill a Services line.

## What the user will see
- In Create and Edit, type a Service No. in a Services line, then press **Enter** or click out of the box. The line fills from SAP.
- Changing Quantity on a line that already has a Service No. runs the lookup again, so the reply matches the new quantity.
- SAP fills these fields: Short Text, Quantity, Unit, Gross Price, Currency, Net Value, Tax Tariff Code and Cost Element. When SAP sends a blank value (such as Gross Price), the line keeps what's already there.
- If SAP returns an error or no data, the line doesn't change and SAP's message shows in a small notice.
- In Display, the boxes stay locked and nothing is sent to SAP.
- API Settings gets a new **Work Order Service Fetch** card. It uses your address and request body, and the same SAP connection as the Component Fetch card.

## What does not change
- Saving a Work Order, the Change and Create requests, Component Fetch and all other SAP calls.
- The Services lines are still not sent to SAP when you save.

## Technical details
- Insert an `sap_api_configs` row "Work Order Service Fetch". Copy its connection from the Component Fetch row: POST `/dam/workorder/order?sap-client=300`. Body template: `{action: SERVICE_FETCH, activity, service_number, quantity}`.
- New file `src/lib/sapWorkOrderServiceFetch.ts`:
  - `selectServiceFetchConfig` finds the API by `ACTION` = SERVICE_FETCH in the POST body template, matched case-insensitively and not by name.
  - `buildServiceFetchPayload` overlays the operation's activity (VORNR), the line's SRVPOS and MENGE onto the template, keeping the template's key casing.
  - `parseServiceFetchResponse` unwraps the proxy envelope and string body, then maps:
    - SERVICE_SHORT_TEXT → KTEXT1
    - QUANTITY → MENGE
    - UNIT → MEINS
    - GROSS_PRICE → BRTWR
    - CURRENCY → WAERS
    - NET_VALUE → NETWR
    - TAX_TARIFF_CODE → TAXTARIFFCODE
    - COST_ELEMENT → SAKTO
  - Blank values are skipped. An error is detected from a STATUS of false or a message of type E/A.
- `OperationExternalDialog.tsx`:
  - Add Enter and blur handlers on the SRVPOS and MENGE cells. The handlers go through an `onServiceLookup` callback prop.
  - Guard each line with a sequence counter so a late reply can't overwrite a newer one, and skip repeat lookups for the same service and quantity.
  - Do nothing when read-only.
- `CreateWorkOrder.tsx` passes the lookup callback using the existing SAP transport, CSRF flow included, and shows SAP's message in the existing notice style.
- Add tests in `src/lib/sapWorkOrderServiceFetch.test.ts` for config selection, the payload, the mapping using the exact sample reply, and the error case.
