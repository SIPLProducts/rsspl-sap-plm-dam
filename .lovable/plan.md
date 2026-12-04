# Order Confirmation Display (IW43-style)

## What you will see
- In the sidebar, **Order Confirmation** gets two sub-entries: **Confirmation** (today's screen, unchanged) and **Display** (new).
- **Display** page, titled "Display PM Order Confirmation: Confirmation Overview":
  - Order box with a Continue button. The order description from SAP appears next to the box.
  - A read-only table, "Confirmations for Operations and Suboperations", built like the SAP screenshot:
    - **Operation rows** (highlighted): Op., Description, Execution Start, Execution End, Forecast work, Work, Earliest start, Latest start, Earliest end date, Latest finish date.
    - **Confirmation rows** under each operation: Posting date, Work centre, Actual work, Unit, Type.
  - Horizontal scroll on small screens, SAP dates shown as DD.MM.YYYY, and zero dates left blank.
  - Clear messages when the order isn't found, the API isn't set up, or SAP is slow.
- Everything shown comes from the SAP reply. Nothing is hardcoded and nothing can be edited or saved.

## Field mapping (Mass Fetch reply)
| Column | SAP field |
|---|---|
| Op. | OPERATION (+ SUB_OPERATION) |
| Description | OPERATION_SHORT_TEXT |
| Execution Start / End | EXECUTION_START_DATE / EXECUTION_END_DATE |
| Forecast work / Work | FORECAST_WORK / WORK |
| Earl. start / Latest start | EARLIEST_START_DATE / LATEST_START_DATE |
| EarliestEndDate / Lat. finish | EARLIEST_END_DATE / LATEST_END_DATE |
| Pstg Dt. | CONFIRMATION_INPUT.POSTING_DATE |
| Work Ctr | CONFIRMATION_INPUT.WORK_CENTER |
| Act. Work / Un. | CONFIRMATION_INPUT.ACTUAL_WORK / UNIT |
| Ty. | CONFIRMATION_INPUT.ACCOUNTING_INDICATOR (Ty.); blank if SAP sends none |
| Order text | HEADER_DATA.ORDER_DESCRIPTION |

Rows are grouped by operation in the order SAP replies. Each confirmation becomes one sub-line under its operation.

## Technical details
- New lazy route `/order-confirmation/display` and page `src/pages/OrderConfirmationDisplay.tsx`.
- Add sidebar children for Order Confirmation. The existing `/order-confirmation` route stays as it is.
- New pure helper `src/lib/orderConfirmationDisplay.ts`. It groups `parseMassFetchResponse` output by operation and formats dates.
- The page reuses `pickMassFetchConfig` and `callOrderConfirmationMassFetch` unchanged. Nothing changes in the API, the existing screen or its validations.
- Add a test for grouping and mapping, based on the existing mass-fetch fixture.
- Reuse the Order Confirmation access permission for the new page.

## Open question
- The **Ty.** column appears as "I20" in your screenshot, but the Mass Fetch reply has no field that clearly holds that value. Until you confirm the SAP key, the column uses ACCOUNTING_INDICATOR.
