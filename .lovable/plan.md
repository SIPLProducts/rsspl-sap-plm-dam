
# SAP PM + DAM — BPML, Scenarios & Activity Plan (RSSPL Jawahar Nagar WTE)

Standalone deliverables — no app code changes. Format mirrors the uploaded `SAP_PM_DAM_Tracker.xlsx` (UCL_Goa PP sample) so RSSPL sees a familiar layout. Kick-off date **02 Jul 2026**.

## Output files (in `/mnt/documents/`)

1. `SAP_PM_DAM_BPML_JawaharNagar.xlsx` — 4 sheets
   - **Team & Contacts** — RSSPL contacts from the uploaded file + SIPL v3 roster
   - **BPML** — Business Process Master List, columns matching the template exactly:
     `Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | TCode / DAM Screen | Scope (X=Yes) | Person (Planning & Execution) | Playbacks (PB1/PB2/PB3) | Completed (Y/N) | BPP ID/Name | BPP Writer | BPP Complete (Y/N) | TC ID/Name | TC Writer | TC Complete (Y/N) | Actual | Test Scenario ID | BPP | Complete (Y/N) | Feedback`
   - **Business Process Scenarios** — E2E scenarios mapped to BPML rows
   - **Activity Plan** — week-by-week plan from 02 Jul 2026 with owner, dates, deliverable, dependency, status
2. `SAP_PM_DAM_BPML_JawaharNagar.docx` — narrative companion (BPML overview, scenario catalogue, activity plan Gantt, roles & governance)

## 1. BPML — Exhaustive SAP PM Coverage

Every standard SAP PM sub-module and TCode is included so nothing is missed. Level 1 = **SAP PM + DAM**. Level 2 groups below; Level 3–6 drill down to activity → TCode / DAM Screen. Scope column pre-filled with `X` for RSSPL Jawahar Nagar; borderline items left blank for RSSPL to confirm.

### A. Technical Objects (Master Data)
- **Functional Location**: IL01/IL02/IL03, IL04 mass, IL05 list, IL06 change docs, ILOS structure display, hierarchy upload (LSMW/LTMC)
- **Equipment**: IE01/IE02/IE03, IE05 list, IE07 multi-level, IE10 mass, IE4N install/dismantle, IE08 change docs, serial number profile (IQ01/02/03), warranty (BGM1/2/3, IE02 warranty tab)
- **Bill of Material**: IB01/IB02/IB03 (Equipment BOM), IB11/12/13 (FL BOM), IB53 where-used, CS20 mass change
- **Measuring Point & Counters**: IK01/IK02/IK03, IK07/IK08 list, IK11/IK12/IK13 measuring documents, IK17 collective entry, IK41 history
- **Class & Characteristics**: CT04, CL02, CL24N (class assignment), CL30N (find by class)
- **Serial Numbers / Individual Objects**: IQ01/02/03/04, IQ08 list, IQ09 stock overview
- **Catalog & Code Groups**: QS41 (catalog), QS42 (code group), QS51 (selected sets) — damage/cause/activity/object part
- **Partners & Permits**: partner determination procedure, permit objects, IPMD

### B. Work Centres & Capacity
- Work Centre create/change/display: IR01/IR02/IR03, CR05 list, CR06 assignments, CR60 hierarchy
- Capacity planning: CM01/CM21/CM25 — load, levelling, tabular
- HR link (personnel number assignment)

### C. Task Lists & Standard Networks
- General maintenance task list: IA05/IA06/IA07, IA08 list
- Equipment task list: IA01/IA02/IA03
- FL task list: IA11/IA12/IA13
- Reference operation sets: CA01/02/03
- Overhaul task lists, calibration task lists
- Assignment to maintenance items

### D. Preventive Maintenance (Plans, Strategies, Scheduling)
- Maintenance strategy: IP11/IP12
- Cycle sets (time/performance): IP13
- Single-cycle plan: IP41
- Strategy plan: IP42
- Multiple counter plan: IP43
- Maintenance item: IP04/IP05
- Scheduling: IP10 single, IP30 deadline monitoring background job, IP24 scheduling overview
- Change scheduling parameters: IP19

### E. Calibration & Inspection Integration
- Calibration order (PM+QM): IA07 calibration task list, calibration inspection lot, QA32/QA11 results recording, QA40 usage decision, IP10 for calibration plans, IK17 for measuring doc entry, certificate print

### F. Notifications
- Types M1 (malfunction), M2 (activity report), M3 (request), Y-custom
- Create/change/display: IW21/IW22/IW23, IW26 (from asset)
- Lists: IW28/IW29 change/display, IW30 multi-level
- Task management inside notification, catalog profiles, priorities & response profile (IMRC1)

### G. Maintenance Orders (Corrective / Breakdown)
- Order types PM01 (planned), PM02 (breakdown), PM03 (refurb), PM04 (calibration), PM05 (project), PM06 (investment)
- Create with/without notification: IW31, IW34 (from notification), IW36 sub-order
- Change/display: IW32/IW33
- Release, print shop paper, permits, PRT/tools assignment
- Component reservation, external services (control key PM02/PM03)
- Confirmation: IW41 individual, IW42 overall, IW44 collective, IW45 cancel, IW43 display
- Time confirmation via CATS (CAT2), Backflush setting
- Order settlement: KO88, KO8G collective, actual cost analysis
- Technical Completion: IW32 TECO, Business Completion: KO02 BUS
- Order info systems: IW38/IW39/IW49 (operations)/IW65 (notif tasks)/IW73

### H. Refurbishment
- Order type PM03, IW81 refurb order, serial number handling, split valuation of spares (movement 101/122/261/262 with valuation type)

### I. Shutdown / Turnaround (revision)
- Revision creation: OIRA / IW22 revision field, mass release/print, revision-based scheduling

### J. Permits, HSE, Safety
- Permit objects, permit assignment to Equipment/FL/Order, digital sign-off via DAM PWA

### K. Spares, Stock, Procurement Integration (PM↔MM)
- Reservation: from order, MB21/MB22/MB23, MB25 list
- Stock lookup: MMBE, MB52, MB51 doc list
- Goods issue: MIGO 261 / 262, print material doc
- Goods receipt: MIGO 101 for refurb, 501 unrestricted, 122 return
- Purchase requisition from order: ME51N/ME52N/ME53N, ME5A list, release strategy
- PO follow-up (visibility only): ME23N, PO history
- Physical inventory (link only): MI31/MI07

### L. Contracts & Services
- Service master: AC03
- Service entry sheet: ML81N
- Service PO / outline agreement: ME31K/ME33K

### M. External Services on Orders
- Control key PM02/PM03, service line items, acceptance, ML81N linkage

### N. Costs & Budgeting
- Order cost display: KOB1/KOB2, S_ALR reports for maintenance cost
- Budget on order (if AUC): KO22, availability control
- Cost centre reports: S_ALR_87013611
- Settlement rules: KSR2_ORC

### O. Warranty & Insurance
- Master warranty BGM1/2/3, warranty check on notification/order, claim tracking

### P. Reporting & Analytics (PMIS)
- Object statistics MCI1 (location), MCI2 (planner group), MCI3 (damage), MCI4 (object class), MCI5 (manufacturer), MCI6 (planning plant), MCI7 (breakdowns), MCI8 (cost)
- Standard analyses MCJB, MCJC
- Order & notif lists: IW38, IW39, IW28, IW29
- KPI derivation: **MTBF, MTTR, PM Compliance, Breakdown Frequency, Equipment Availability, Maintenance Cost, Spare Life**
- SAP standard reports vs DAM dashboards reconciliation rows

### Q. Configuration & Master Data Setup (implementation-side)
- Enterprise structure — maintenance plant, planning plant, planner group, work centres
- Number ranges for FL, Equipment, Notification, Order, Task List, Measuring Point
- Order types, notification types, priority & response profile, catalog profile, activity types
- Costing variant, settlement profile, valuation categories
- Authorizations & roles (PM_END_USER, PM_PLANNER, PM_MAINTAINER, PM_ADMIN)

### R. Integration Layer (SAP ↔ DAM via NetWeaver Gateway/OData through Render proxy)
One BPML row per SAP call used by DAM (matches services already in `src/lib/sap*.ts`):
- Equipment create/change/lookup, FL create/change/lookup, Notification create/change, Work Order create/change/lookup/confirmation, Task List create, Purchase Requisition create/change/list, Stock lookup, Measuring Point/Document, CSRF token fetch, error/retry handling

### S. DAM Application Scope (Salient Features) — same tree, "DAM Screen" instead of TCode
- Login, RBAC & user role management, install-as-PWA
- Equipment / FL browser, warranty highlight, QR generation + scan-to-fill
- Notification (M1/M2/M3) create-approve-execute on mobile with offline queue
- Work Order create/release/confirm/TECO on mobile
- PM Plan viewer, calibration due list, maintenance due list
- Spares & stock lookup, reservation, PR create
- KPI dashboards (MTBF, MTTR, PM Compliance, Breakdown, Availability, Cost, Spare Life)
- KPI cheat sheet, filter panel
- Sharvi AI assistant (natural-language KPI Q&A)
- Master data upload utilities
- Help & Support, SAP integration console
- Notification store, banner alerts

### T. Cutover, Data Migration, Training, Hypercare
- Templates: FL, Equipment (with warranty), BOM, Task List, Measuring Point, Plans, Catalogs, Open Notifications, Open Orders
- Mock load 1, Mock load 2, Final load
- Reconciliation reports (SAP vs source)
- Training: key user, end user, mobile install
- Cutover checklist, Go/No-Go, Hypercare log

Rows use hierarchical Level 1–6; scope pre-filled per RSSPL WTE proposal. Owners pre-assigned to SIPL v3 roster (SAP: Bala/Suresh/Shiva Prasad/Mounika/Surya/Yashaswini · UI: Chandra/Goutham · Master Data: TBD · Integration Testing: Vijay Sai/Mahitha) and RSSPL contacts from the uploaded contact list.

Formulas at top of BPML: total in-scope, % complete by Level 2, count of open BPPs/TCs, count of failed test cases.

## 2. Business Process Scenarios (~30 E2E BPS-###)

Grouped: Master Data Load, PM Cycle, Calibration Cycle, Breakdown-to-Closure (with mobile QR), Refurbishment, Permit-to-Work, Shutdown/Revision, Spares Procurement, External Services, Cost Reporting, KPI Reconciliation, Offline Field Use, Sharvi AI, RBAC/Role Switching, SAP Integration Fault Handling. Each row: Pre-req · Steps · Expected Result · DAM Screen · SAP T-code · Owner · Priority · Playback · Status.

## 3. Activity Plan — Post Kick-Off 02 Jul 2026 (24 weeks + 12-week hypercare)

```text
Phase                    Weeks    Dates (2026)              Key Activities
Mobilisation             W1-W2    02 Jul – 15 Jul           Kick-off, VM/API deploy on RSSPL Dev, access, PMO
As-Is & BPD              W3-W5    16 Jul – 05 Aug           Walk-through, workshops, BPML sign-off, BPD freeze
Configuration            W6-W9    06 Aug – 02 Sep           SAP PM config (enterprise struct, master data, strategies,
                                                             task lists, catalogs, order types, permits), DAM tenant
DAM Setup & Integration  W6-W14   06 Aug – 07 Oct           DAM screens, SAP OData bindings via Render proxy, QR,
                                                             offline, KPI dashboards, Sharvi AI tuning
Data Migration           W10-W13  03 Sep – 30 Sep           Templates, mock loads, cutover load rehearsal
SIT                      W14-W16  01 Oct – 21 Oct           Integration testing (Vijay Sai, Mahitha), defect fix
UAT                      W17-W19  22 Oct – 11 Nov           RSSPL UAT, sign-off, training material freeze
Training                 W19-W20  05 Nov – 18 Nov           Key-user + end-user training, DAM install on devices
Cutover & Go-Live        W21-W22  19 Nov – 02 Dec           Final data load, go/no-go, Go-Live
Hypercare                W23-W34  03 Dec 26 – 24 Feb 27     3-month hypercare per proposal
```

Activity Plan columns: `Phase | Week | Activity | Owner (SIPL/RSSPL) | Start | End | Deliverable | Dependency | Status`. Row 1 tag: "Kick-off: 02 Jul 2026". Colour-coded status.

## Formatting & QA

- Arial 10, frozen header, filters on BPML & Scenarios, v3 kickoff colours (Navy `1F2A6B`, Orange `E97A2A`)
- Excel formulas for all counts/%; recalculate with `recalculate_formulas.py`; zero-error confirmation
- QA pass verifying: headers match uploaded template exactly, every SAP PM sub-module A–T represented, scope counts non-zero per Level 2, activity dates arithmetic correct from 02 Jul 2026

## Open items (defaults if not answered)

- Scope pre-filled `X` on all Master Data, PM Plans, Calibration, Notifications, Orders, Confirmations, Spares, KPI, DAM screens, and Integration rows. Advanced items (Shutdown/Revision, Investment orders PM06, Service entry, Physical inventory) left blank for RSSPL confirmation.
- Owners editable in-sheet.
