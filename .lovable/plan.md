# Gate Pass (RGP and NRGP) with three-stage approval

## Goal
Add two new Gate Pass modules under the Requisition Letter menu, following the uploaded sheets:
- **Returnable Gate Pass** (T-Code ZPM_RGP)
- **Non-Returnable Gate Pass** (T-Code ZPM_NRGP)

Each has seven tabs: Create, Change, Display, Report, Store Incharge, Plant SCM Head and Plant Head. The existing Requisition Letter RGP/NRGP screens stay as they are.

## Menu
Under "Requisition Letter-Gate Pass", add two items next to the current two:
- Returnable Gate Pass
- Non-Returnable Gate Pass

Each item opens a start page with the seven tabs, laid out like the current Requisition Letter start page.

## Screens (both types; differences noted)
1. **Create, step 1:** enter the Requisition Letter No. The app loads that letter through the existing Requisition Letter Display, filtered by its type (RGP or NRGP).
2. **Create, step 2:** shows the fields from the sheets:
   - Plant Name and Plant Code (read-only, from the letter)
   - Date (today)
   - RL No.
   - Department (from the letter; the list is Electrical, Mechanical, C&I, Operations, HSE, IT, Civil)
   - Maintenance Order, Purchase Order and Sending To (60 characters)
   - Vehicle No. (10 characters) and Purpose (40 characters)
   - Expected Date of Return (**RGP only**)
   - 8 material rows: S.No, Material Code, Description, UOM, Qty (6 characters) and Remarks (40 characters)
   - Prepared By (20 characters)
   - Three signature blocks: Store Incharge, Plant SCM Head and Plant Head
   - A "Send to Store Incharge Approval" button
3. **Change:** enter the Gate Pass No., then edit the same form. Plant, Plant Code and RL No. stay locked. Each stage shows Approved or Rejected.
4. **Display:** read-only view of the same form with approval status, plus Print.
5. **Report:** filters for Plant, Date, Department, Maintenance Order, Purchase Order and RL No. The results table opens Display.
6. **Store Incharge, Plant SCM Head and Plant Head tabs:** each lists the gate passes waiting at that stage. View opens the full details with Approve and Reject. These tabs reuse the existing HOD Action list and View pattern.
   - A stage only becomes available after the previous stage approves: Store Incharge, then Plant SCM Head, then Plant Head.
   - The approval history shows each stage with its name, date and decision.

## Print
- **Returnable:** follows the RGP print sheet:
  - Hyderabad MSW Energy Solutions header, address and the "RETURNABLE GATE PASS" title
  - Plant Name/Code, Gate Pass No., Date, Sending To, Vehicle No., Purpose, Reference Doc. No. and Expected Date of Return
  - 9 material rows
  - Prepared By
  - Four signature blocks: Store Incharge, Plant SCM Head, Plant Head and Receiver
- **Non-Returnable:** no separate print sheet was supplied. It uses the NRGP sheet's fields and has no Expected Return Date. I'll point out this gap instead of copying the RGP layout as-is.
- Printing hides the menu, header and buttons.

## SAP connection (waiting for your APIs)
- All screens, validation, print and the approval tabs are built now.
- Seven API cards per type are added to API Settings with empty addresses. Nothing is invented.
- Until you share the APIs, Create, Change, Display, Report and Approve/Reject show "SAP API not configured yet" and never pretend to succeed.
- The step 1 letter lookup works now, through the existing Requisition Letter Display.
- Once the APIs arrive, I'll connect each button to its own API. A write only counts as successful when SAP returns a clear success and the gate pass number.

## Technical details
- New pages:
  - `src/pages/GatePassRgp*.tsx` and `GatePassNrgp*.tsx`, sharing a `GatePassForm` component with a `type` prop for the RGP/NRGP differences
  - `GatePassApprovalQueue` with a `stage` prop
  - `GatePassPrint`
- Routes go under `/gate-pass/returnable/*` and `/gate-pass/non-returnable/*`. Existing routes are untouched.
- New `src/lib/sapGatePassConfigs.ts` seeds the inactive placeholder configs, and they are added only when missing. Each config is picked by type and action, and every request includes the gate-pass type.
- Approvals reuse the existing HOD action confirmation and result popup. No second approval mechanism is added.
- Tests will check:
  - The RGP/NRGP field differences
  - Field length limits
  - Stage order, so a later stage can't be approved before an earlier one
  - That nothing succeeds without a configured API
