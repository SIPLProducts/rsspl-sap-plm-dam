# One-Page Business Case — DAM Web/PWA + SAP PM

Standalone deliverable. No app code changes.

## Output (in `/mnt/documents/`)

`DAM_SAP_PM_Business_Case_OnePager.docx` — single page, RSSPL/HBL-agnostic (client name left as `<Client>` placeholder so it can be reused; ask below if you want it hard-coded).

## Page Layout (fits on one A4)

**Header band** (navy `1F2A6B` / orange `E97A2A`, matching kickoff deck)
- Sharvi Infotech + client logo placeholders
- Title: "Digital Asset Maintenance (DAM) with SAP PM — Business Value at a Glance"

**Section 1 — Why this Solution (2–3 lines)**
One-paragraph problem statement: SAP PM is powerful but desktop-bound, GUI-heavy, and slow to adopt on the shop floor; DAM PWA puts SAP PM in the technician's hand with QR, offline, dashboards and AI.

**Section 2 — Top Business Benefits (compact 2-column bullets, ~10 items)**
- Faster breakdown response (QR scan → notification in <30 sec)
- Higher PM compliance & uptime (mobile due-list, push alerts)
- Reduced MTTR / improved MTBF with real-time confirmations
- Paperless shop floor — no job cards, no re-keying
- Offline-first: works in plant black-spots, syncs when online
- Real-time KPI dashboards (MTBF, MTTR, PM %, Availability, Cost, Spare Life)
- Sharvi AI assistant — natural-language KPI & how-to queries
- Role-based access; unlimited users at fixed cost
- Faster spares visibility (Stock Lookup, PR create from mobile)
- Better audit trail, warranty tracking, permit sign-off

**Section 3 — SAP PM Alone vs SAP PM + DAM (comparison table, 6 rows)**
| Capability | SAP PM Only | SAP PM + DAM |
|---|---|---|
| Field usability | SAP GUI / Fiori licences | PWA on any phone/tablet, install once |
| Data capture at source | Manual, delayed | QR scan, voice, photo, offline |
| Licences | Named-user, per-seat cost | Unlimited users, one-time + AMS |
| KPI dashboards | Custom BW/Analytics effort | Ready dashboards, day-1 |
| AI assistance | None | Sharvi AI built-in |
| Adoption time | Weeks of training | Minutes — consumer-grade UX |

**Section 4 — Expected Outcomes (single line each, quantified)**
- 30–50% faster notification-to-order cycle
- 15–25% improvement in PM compliance
- 10–20% reduction in unplanned downtime
- 100% traceability of assets, spares, warranty & permits
- ROI typically within 9–12 months of Go-Live

**Footer band**
- "Powered by Sharvi Infotech — SAP PM + DAM PWA + Sharvi AI"
- Contact line placeholder

## Formatting

- A4, 0.6" margins, Arial 10 body / Arial 14 title, tight paragraph spacing so it fits on one page
- Navy headings, orange accent rule, thin border table
- Bullet lists use `LevelFormat.BULLET` (no unicode)
- After generation: convert to PDF → PNG → visually verify it renders as exactly one page; if it overflows, tighten spacing and regenerate

## Question before I build

Should the client name be hard-coded (e.g. "ReSustainability Ltd — Jawahar Nagar WTE" or "HBL Power Systems") or left as a `<Client Name>` placeholder for reuse? I'll default to a `<Client Name>` placeholder if not specified.
