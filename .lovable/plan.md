## Plant Maintenance Overview Deck (PPTX) + Help & Support Integration

Generate a polished **Microsoft PowerPoint deck** that gives a complete walkthrough of the Plant Maintenance application — **executive summary**, features, real-world scenarios, end-to-end process flows, and KPI definitions — and surface it as a download card on the **Help & Support page**.

---

### Deliverable 1 — PowerPoint File (`/mnt/documents/`)

**File**: `Plant_Maintenance_Overview.pptx` (~28–30 slides, 16:9, Midnight Executive palette — navy `#1E2761` + ice-blue `#CADCFC` + white, matching the app brand).

**Deck structure**:

1. **Cover** — Title, subtitle "Sharvi AI Plant Maintenance Suite — Executive Summary, Features, Scenarios, Process Flows & KPIs", date, version.
2. **Agenda** — 7 sections with icons.

**Executive Summary section (3 slides)** — NEW:
3. **Executive Summary — At a Glance** — One-page board-ready summary: vision, problem statement, solution in 1 line, 4 big-stat callouts (e.g. "7 KPIs tracked", "5 personas", "100% SAP-aligned", "Real-time dashboards").
4. **Business Value & ROI** — Three columns: Cost reduction (lower MTTR, fewer breakdowns), Productivity (higher availability, PM compliance), Compliance (audit trail, calibration certs). Each with a stat + 2-line writeup.
5. **Why this Solution** — Differentiators: SAP ECC-aligned data model, Sharvi AI assistant, mobile/PWA, role-based access, plug-and-play with live SAP via proxy.

**Solution Overview**:
6. **What is Plant Maintenance?** — Definition, business value, SAP PM module scope.
7. **Solution Architecture** — Diagram (UI → Lovable Cloud → SAP ECC mock/live layer).
8. **Module Map** — Visual 3×3 grid: Equipment, Functional Locations, Work Orders, Notifications, Maintenance Plans, Calibration, Inventory, Procurement, Reports.

**Features section (5 slides)** — one slide per pillar, icon + 4–5 bullets each:
9. Equipment & Functional Location management (IE01/IE02, IL01, QR codes, warranty)
10. Notifications & Work Orders (IW21, IW31, IW32, confirmations, RBAC)
11. Preventive & Calibration Maintenance (MPLA, IP24, IK17, due-date logic)
12. Inventory, Spares & Procurement (MB51, ME51N/ME52N, permits)
13. Dashboards, KPIs & Sharvi AI assistant

**Scenarios section (4 slides)** — real-world "day in the life" stories with roles:
14. *Breakdown Scenario* — Operator raises QM01 → Planner creates IW31 → Technician confirms IW41 → KPI updates.
15. *Preventive Maintenance Scenario* — IP10 schedule call → Auto WO → Compliance KPI.
16. *Calibration Scenario* — Due list → IK17 reading → Cert upload → Next due date.
17. *Procurement Scenario* — Stock shortfall → ME51N PR → Approval → GR → Issue to WO.

**Process Flows section (4 slides)** — flow diagrams built with native PPTX shapes & arrows:
18. **Breakdown Maintenance Flow**: Notification → Assign → Plan → Release → Execute → Confirm → TECO → Close.
19. **Preventive Maintenance Flow**: Strategy → Task list → Maintenance plan → Schedule call → Order → Execute → Counter update.
20. **Calibration Flow**: Measuring point → Reading → Tolerance check → Notification (if OOT) → Cert → Next due.
21. **Procure-to-Pay for Spares**: Reservation → PR → PO → GR → Issue → Cost posting.

**KPIs section (8 slides)** — overview + one slide per KPI with formula box, target band, and short writeup:
22. KPI dashboard overview (7 KPIs at a glance)
23. Equipment Availability % — formula, ≥95% target, business meaning
24. MTBF — Mean Time Between Failures
25. MTTR — Mean Time To Repair
26. PM Compliance %
27. Breakdown Frequency
28. Maintenance Cost
29. Spare Life

**Closing**:
30. Roadmap & roles (Admin / Planner / Technician / Production / Viewer)
31. Thank-you / contact slide

**Design system**:
- Cover + section dividers: dark navy background, white text.
- Executive Summary slides: premium feel — large stat callouts (60–72 pt numbers) with small labels, ice-blue accent shapes.
- Content slides: white background, navy headings (32–40 pt), 14–16 pt body.
- Every slide has a visual element (icon-in-circle, flow arrows, stat callout, or 2-column layout).
- Process-flow slides use rounded rectangles + arrow connectors built natively in PPTX.
- KPI slides use a boxed grey formula block + colored RAG threshold pills.
- Footer: "Sharvi AI Plant Maintenance Suite • Confidential" + slide number.

**Generation method**:
- Node script (`/tmp/build_pm_deck.js`) using `pptxgenjs`.
- QA: convert to PDF + per-slide JPEGs via LibreOffice; visually inspect every slide for overflow / overlap / cut-off text; re-render until clean.
- Deliver via `<lov-artifact>`.

---

### Deliverable 2 — Help & Support page integration

Extend `src/pages/HelpSupport.tsx` to add a new **"Resources & Downloads"** card (placed in the right-hand column above "Contact Support") containing:

- **Plant Maintenance Overview Deck (.pptx)** — title, 1-line description, Download button → links to `/Plant_Maintenance_Overview.pptx` (copied into `public/`).
- **Plant Maintenance KPI Functional Spec (.docx)** — already in `public/`, surfaced here too for consistency.

Card uses existing shadcn `Card`, `Button`, `Download` icon — no new dependencies.

```text
Help & Support
 ├── Search
 ├── Quick Guides + FAQs (left col)
 └── Right column
      ├── Resources & Downloads   ← NEW
      │    ├── PM Overview (.pptx)   [Download]
      │    └── KPI Functional Spec (.docx) [Download]
      ├── Contact Support
      ├── Submit a Ticket
      └── System Info
```

---

### Technical Details

- **Files added**: `public/Plant_Maintenance_Overview.pptx` (copied from `/mnt/documents/` after generation).
- **Files modified**: `src/pages/HelpSupport.tsx` — add Resources card.
- **Build script**: ad-hoc Node script in `/tmp/`, not committed.
- **Dependencies**: none new (`pptxgenjs` used at build-time only).
- **No DB / edge-function / auth changes**.
- **Artifact delivery**: `<lov-artifact path="Plant_Maintenance_Overview.pptx" mime_type="application/vnd.openxmlformats-officedocument.presentationml.presentation">` for immediate download, plus permanent in-app access via Help & Support.
