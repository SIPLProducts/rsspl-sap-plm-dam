

## Functional Specification Document — Plant Maintenance KPIs

Generate a professional **Microsoft Word (.docx)** functional specification document covering all 7 Plant Maintenance KPIs in this app. The document will detail SAP table structures, field-level mappings, table joins, and data flow logic that a SAP ABAP / functional consultant can use to build each KPI from scratch. A condensed version of the same content will also be made available **inside each KPI screen** as an additional "Tech Spec" tab in the existing cheat sheet panel.

---

### Deliverable 1 — Word Document (`/mnt/documents/`)

**File**: `Plant_Maintenance_KPI_Functional_Spec.docx`

**Document structure**:

1. **Cover page** — Title, version (v1.0), date, author (Sharvi AI Plant Maintenance Suite).
2. **Table of contents** (auto-generated, hyperlinked).
3. **Introduction** — Purpose, audience (SAP functional/ABAP consultants), scope, glossary.
4. **Common SAP tables reference** — One-page summary of recurring tables (`EQUI`, `EQKT`, `IFLOT`, `AFKO`, `AFRU`, `AUFK`, `QMEL`, `QMIH`, `IHPA`, `T352B`, `MARA`, `MSEG`, `COEP`, `MPLA`, `MHIS`).
5. **Per-KPI sections** (7 sections, one per KPI), each containing:
   - **KPI name + business definition** (1 paragraph)
   - **Formula** (boxed, monospace)
   - **Source SAP tables table** — columns: Table | Description | Key fields
   - **Field-level mapping table** — columns: KPI variable | SAP table | SAP field | Data type | Notes
   - **Join logic** — explained step-by-step + ASCII join diagram
   - **Sample SQL/SE16 pseudo-query**
   - **Worked example** with real values
   - **Thresholds / RAG colour rules**
   - **Edge cases & assumptions**
6. **Appendix** — Common SAP status codes, transaction-code cross-reference (IW39, IW28, IH08, IK17, IP24, MB51, etc.), revision history.

**KPIs covered** (each ≈ 2 pages):

| # | KPI | Primary tables | Key joins |
|---|---|---|---|
| 1 | Equipment Availability % | `EQUI`, `AFKO`, `AFRU`, `QMEL`, `QMIH` | EQUI.EQUNR → AFIH.EQUNR → AFKO.AUFNR → AFRU.AUFNR; EQUI.EQUNR → QMIH.EQUNR → QMEL.QMNUM |
| 2 | MTBF | `EQUI`, `QMEL`, `QMIH`, `IHPA`, `IK17` (IMRG/IMPTT) | EQUI.EQUNR → QMIH.EQUNR (filter QMART='M2'); EQUI.EQUNR → IMPTT.MPOBJ → IMRG (operating hours) |
| 3 | MTTR | `AFKO`, `AFIH`, `AFVC`, `AFRU` | AFIH.AUFNR → AFKO.AUFNR → AFVC.AUFPL → AFRU.AUFPL (sum ISMNW) |
| 4 | PM Compliance | `MPLA`, `MHIS`, `AFKO`, `AFIH` | MPLA.WARPL → MHIS.WARPL (scheduled call dates) → AFIH.WARPL → AFKO.AUFNR (actual finish GLTRI) |
| 5 | Breakdown Frequency | `QMEL`, `QMIH`, `EQUI`, `IFLOT` | QMEL.QMNUM → QMIH.QMNUM (filter QMART='M2'); QMIH.EQUNR → EQUI; QMIH.TPLNR → IFLOT |
| 6 | Maintenance Cost | `AUFK`, `AFKO`, `COEP`, `COSS`, `COSP`, `MSEG` | AUFK.AUFNR → COEP.OBJNR (actual costs); AUFK.AUFNR → MSEG.AUFNR (material issues 261) |
| 7 | Spare Life | `MARA`, `MARC`, `MSEG`, `EQBS`, `EQUI` | MARA.MATNR → MSEG.MATNR (movement 261/262 install date) → EQBS.EQUNR; MARA classification → expected life characteristic via `AUSP`/`KSML` |

**Document styling**:
- US Letter, 1" margins, Arial 11pt body, navy `#1E2761` headings.
- Boxed formulas in light grey shading.
- Tables with header shading, cell borders, alternating row stripe.
- Page header: *"Plant Maintenance KPI — Functional Specification"*.
- Page footer: page numbers + confidentiality note.

**Generation method**:
- Use `docx-js` skill (Node script, `npm install -g docx`).
- Generate to `/mnt/documents/Plant_Maintenance_KPI_Functional_Spec.docx`.
- QA: convert to PDF + per-page JPEGs via LibreOffice and visually inspect every page; fix layout/overflow issues; re-render until clean.
- Deliver via `<lov-artifact>` tag.

---

### Deliverable 2 — In-app "Tech Spec" tab on KPI Cheat Sheet

Extend the existing `KpiCheatSheet.tsx` so each KPI panel becomes a **two-tab** view:

- **Overview** (existing content — what it is, formula, example, thresholds)
- **Tech Spec** (new) — condensed version of the Word doc content for that single KPI:
  - SAP tables list (Badge-styled)
  - Field-mapping table (UI variable → SAP table.field)
  - Join logic (small ASCII diagram in a `<pre>` block)
  - Sample SE16 / SQL snippet
  - Link/button: *"Download full functional spec (.docx)"* — points to the generated artifact

**Implementation**:
- Extend `KPI_CHEAT_SHEETS` constant with a new `techSpec: { tables, fieldMap, joins, sampleQuery }` block per KPI.
- Use existing shadcn `Tabs`, `Table`, `Badge`, `ScrollArea` — no new dependencies.
- Tech Spec content is purely static client-side reference (no backend).

```text
KPI Cheat Sheet (Sheet panel)
 ├── Tab: Overview     ← existing
 └── Tab: Tech Spec    ← new
       ├── SAP Tables (badges)
       ├── Field Mapping (table)
       ├── Join Logic (ASCII diagram)
       ├── Sample Query (code block)
       └── [ Download full spec .docx ]
```

---

### Technical Details

- **Doc generation script**: ad-hoc Node script (`/tmp/build_kpi_spec.js`) using `docx-js`. Not committed to the repo.
- **Files added**: none on backend; only `KpiCheatSheet.tsx` extended.
- **Files modified**: `src/pages/kpi/KpiCheatSheet.tsx` (add Tabs + techSpec data + download button).
- **No DB / edge-function changes**.
- **No new npm dependencies** (Tabs already in shadcn).
- **Artifact delivery**: Word file emitted to `/mnt/documents/` and surfaced via `<lov-artifact>` so the user can download immediately and also reference it from inside each KPI screen.

