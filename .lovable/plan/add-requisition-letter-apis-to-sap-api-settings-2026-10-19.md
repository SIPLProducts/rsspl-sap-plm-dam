# Add Requisition Letter APIs to SAP API Settings

## What you will see
Seven new cards in SAP API Settings → APIs, the same style as the existing cards:

| Card | Method | Path |
|---|---|---|
| RL Create | POST | /dam_form_apis/req_letter/rgp?sap-client=300 |
| RL Approve | POST | same |
| RL Reject | POST | same |
| RL Revoke | POST | same |
| RL Change | PUT | same |
| RL Display | GET | same |
| RL Report | POST | /dam_form_apis/rl_report/report?sap-client=300 |

- Module: "Requisition Letter". Each card stores the request body from the PDF as its template (e.g. `ACTION: CREATE` with header + ITEMS for Create, `action/rl_no/remarks` for Approve/Reject/Revoke, the PLANT/PASS_DATE/DEPARTMENT ranges for Report).
- Each card uses its own login (override switched on in Credentials). The username SARVIINFO4 is prefilled; the password is left blank for you to type once in each card's Credentials tab, so it is never written into the code.
- Host comes from the active SAP system / middleware as usual, so the Test (play) button works through the existing proxy.
- No new screen; no other cards, screens or API behavior change.

## Technical details
- Add a one-time, idempotent seed in the existing default-config list used by `SapIntegration.tsx` / `sapConfig.ts`: insert only if no config with the same name exists, so user edits are never overwritten.
- Relative endpoint paths, `authType: basic`, credentials override flag on, `isActive: true`.
- Add a small test asserting the 7 configs (name, method, path) are seeded once and not duplicated.
