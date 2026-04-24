

## Add "How is this KPI calculated?" Cheat Notes to KPI Screens

Add an inline, click-to-reveal **cheat sheet** on every Plant Maintenance KPI screen that explains — in plain language — what the KPI means, the formula used, the data sources, and how to interpret the result. This helps users (and clients during demos) instantly understand the logic behind each chart and table.

---

### What the user sees

On every KPI page (Equipment Availability, MTBF, MTTR, PM Compliance, Breakdown Frequency, Maintenance Cost, Spare Life), a small **"How is this calculated?"** button appears in the top-right of the page header (next to the title).

Clicking it opens a clean side **Sheet** (slides in from the right) titled *"KPI Cheat Sheet — <KPI name>"* containing:

1. **What it is** — one-paragraph plain-language definition.
2. **Formula** — boxed monospace formula with variables explained.
3. **Example calculation** — small worked example using real-looking numbers.
4. **Data sources** — which SAP tables / fields the data comes from (e.g. `IW39 → MTBF`, `IH08 → Equipment master`, `IW28 → Notifications`).
5. **How to read the chart** — colour legend (green/amber/red thresholds) explained.
6. **Good vs bad** — target benchmarks and what "healthy" looks like.

A second compact button **"Show formula"** sits inline above each chart for quick at-a-glance reference (a small `Info` icon with a tooltip showing just the formula).

---

### KPI content map

| KPI Page | Formula | Thresholds |
|---|---|---|
| **Equipment Availability %** | `(Total Hours − Downtime Hours) / Total Hours × 100` | ≥95% Good · 85–94% Fair · <85% Critical |
| **MTBF** | `Total Operating Hours / Number of Failures` | ≥400h Excellent · 200–399h Average · <200h Poor |
| **MTTR** | `Total Repair Hours / Number of Repairs` | ≤3h Fast · 3–6h Average · >6h Slow |
| **PM Compliance** | `Completed PM Tasks On-Time / Scheduled PM Tasks × 100` | ≥90% On Track · 75–89% At Risk · <75% Behind |
| **Breakdown Frequency** | `Count of Breakdown Notifications per Equipment per Period` | ≤2 Low · 3–5 Middle · ≥6 High |
| **Maintenance Cost** | `Σ (Labour Cost + Material Cost) per Order` | Trend month-over-month; pie by type |
| **Spare Life** | `Used Months / Expected Life Months × 100` | <70% Healthy · 70–95% Monitor · ≥95% Critical |

---

### Technical Details

- **New shared component**: `src/pages/kpi/KpiCheatSheet.tsx` — accepts `{ kpiKey: KpiKey }` and renders the trigger button + Radix `Sheet` with the relevant content. All 7 cheat sheets live in a single `KPI_CHEAT_SHEETS: Record<KpiKey, CheatSheetContent>` constant for easy editing.
- **Layout integration**: Modify `src/pages/kpi/KpiPageLayout.tsx` to accept an optional `kpiKey` prop and render `<KpiCheatSheet kpiKey={kpiKey} />` in the page header beside the title.
- **Page wiring**: Pass `kpiKey="availability" | "mtbf" | "mttr" | "pmCompliance" | "breakdown" | "cost" | "spareLife"` from each of the 7 KPI pages.
- **Inline formula chip**: A small reusable `<FormulaTooltip formula="..." />` component used above each chart card — uses existing `Tooltip` from `components/ui`.
- **Styling**: Uses existing shadcn `Sheet`, `Card`, `Badge`, `Separator`, and lucide `Info`/`Calculator`/`HelpCircle` icons. Matches current modern-enterprise glass aesthetic. No new dependencies.
- **No backend changes** — content is fully static client-side reference material.

```text
KPI Page Header
 ├── Title + subtitle
 └── [ ⓘ How is this calculated? ]  ← opens slide-in Sheet
            │
            ▼
 ┌─ Cheat Sheet ─────────────────────┐
 │ What it is                         │
 │ Formula  (boxed)                   │
 │ Example  (worked numbers)          │
 │ Data sources (SAP tables)          │
 │ Chart legend                       │
 │ Target benchmarks                  │
 └────────────────────────────────────┘
```

