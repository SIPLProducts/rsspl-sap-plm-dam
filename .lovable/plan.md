# Order Confirmation – SAP-style screen redesign (IW41 layout)

Visual-only redesign of the existing Order Confirmation page, modelled on SAP "Enter PM Order Confirmation" (Initial Screen → Operation Overview → Actual Data). Same fields, same buttons, same SAP requests.

## Layout

```text
[Order Confirmation]                      [Fetch Details] [Confirm] [Cancel]
+-- Order ------------------------------------------------------------+
| Order [AUFNR]  <order short text>     System Status [..]            |
| Oper./Act. [VORNR] <operation text>   Confirmation No. [RUECK]      |
+---------------------------------------------------------------------+
+-- Operations and sub-operations (after Fetch Details) --------------+
| Op. | Work Ctr | Plnt | Work | Unit | Operation short text          |
|  click a row -> fills Operation / Work Center / Plant                |
+---------------------------------------------------------------------+
+-- Confirmation Data -------------------------------------------------+
| Work Center [..][Plant]       | Posting Date [..]                    |
| Personnel no. [..]            | Wage type / Acct indicator (if set)  |
| Actual Work [..][Unit]        | Activity Type [..]                   |
| [ ] Final Confirmation  [ ] No Remaining Work  [ ] Clear Open Res.  |
|                               | Remaining Work [..][Unit]            |
| Work Start  [date][time]      | Actual Duration [..][Unit]           |
| Work Finish [date][time]      | Forecast End [date][time]            |
| Reason [..]                   |                                      |
| Confirm. text [.......................................]              |
+---------------------------------------------------------------------+
+-- Order Details (read-only, after fetch) ----------------------------+
| Type, Functional Location, Planner Group, Plant, Maint. Activity     |
| Components table (Item, Material, Storage, Qty, ...)                 |
+---------------------------------------------------------------------+
```

- SAP-style section headers (label left, value right, compact rows, field + unit pairs side by side), using the compact Work Order look (IBM Plex Sans, small inputs, light section header bar) and existing theme colours (works in Light/Dark/Glass).
- Checkboxes instead of toggle switches for the X indicators, as in SAP.
- Mobile: sections stack into one column.

## Rules kept unchanged
- Fields still come only from the active "Order Confirmation" API configuration; each configured field is placed into its SAP section by its SAP key (e.g. AUFNR, VORNR, ARBPL, WERKS, PERNR, BUDAT, ISMNW/ACT_WORK, ISMNE, AUERU, LEKNW, AUSOR, OFMNW, ISDD/ISDZ, IEDD/IEDZ, GRUND, LTXA1). Any configured field not recognised goes into an "Additional fields" section — nothing is dropped, nothing hardcoded is added.
- Final Confirmation still disables Actual Work; same date/time/number input handling.
- Fetch Details, Confirm, Cancel, payload building, SAP result checks and messages untouched.
- Clicking an operation row only fills the visible boxes it maps to (if those fields are configured).

## Technical
- Edit only `src/pages/OrderConfirmation.tsx` (render part) plus a small `src/lib/orderConfirmationLayout.ts` mapping SAP keys → section/row/unit partner; scoped styles in `src/styles/work-order-workspace.css`-style local class.
- Test: every configured field lands in exactly one section (unknown keys go to Additional).
