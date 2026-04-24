## Add Application Screenshots to Plant Maintenance Overview Deck

Enhance the existing `Plant_Maintenance_Overview.pptx` by embedding **real screenshots from the running application** next to the relevant feature, scenario, process flow, and KPI slides — so viewers see exactly what each module looks like in the product.

---

### Approach

1. **Capture screenshots** of every relevant route in the live preview using the browser tool at 1920×1080:
   - `/` Dashboard
   - `/equipment`, `/functional-locations`, `/work-centres`
   - `/notifications`, `/work-orders`, `/order-confirmation`
   - `/maintenance-due`, `/calibration-due`, `/measuring-points`, `/measuring-documents`
   - `/inventory/*` (stock, permits), `/planning/*` (PR, PO)
   - `/sharvi-ai`, `/sap-integration`, `/user-roles`
   - `/kpi/equipment-availability`, `/kpi/mtbf`, `/kpi/mttr`, `/kpi/pm-compliance`, `/kpi/breakdown-frequency`, `/kpi/maintenance-cost`, `/kpi/spare-life`
   - `/login` (for cover/intro visual)

2. Save each screenshot as a JPEG under `/tmp/pm_shots/` and embed as **base64** in the PPTX (required for LibreOffice PDF QA).

3. **Re-generate** `Plant_Maintenance_Overview.pptx` via an updated Node script (`pptxgenjs`), keeping the existing 31-slide structure and Midnight Executive palette, and adding screenshots in a consistent **right-half image / left-half text** layout (or full-bleed for dashboard-style slides).

---

### Slide-by-Slide Screenshot Mapping

| # | Slide | Screenshot |
|---|-------|------------|
| 1 | Cover | Subtle dashboard thumbnail bottom-right |
| 6 | What is PM? | Dashboard hero |
| 8 | Module Map | Sidebar nav screenshot |
| 9 | Equipment & FLOC | `/equipment` + `/functional-locations` (2-up) |
| 10 | Notifications & WO | `/notifications` + `/work-orders` (2-up) |
| 11 | Preventive & Calibration | `/maintenance-due` + `/calibration-due` (2-up) |
| 12 | Inventory & Procurement | `/inventory/stock` + `/planning/pr` (2-up) |
| 13 | Dashboards & Sharvi AI | `/` dashboard + `/sharvi-ai` (2-up) |
| 14 | Breakdown Scenario | `/notifications` create + `/work-orders` |
| 15 | PM Scenario | `/maintenance-due` |
| 16 | Calibration Scenario | `/measuring-documents` |
| 17 | Procurement Scenario | `/planning/pr` |
| 22 | KPI overview | KPI dashboard tiles |
| 23–29 | Per-KPI slides | One screenshot of each `/kpi/*` page |
| 30 | Roadmap & roles | `/user-roles` |

Slides without a natural screen (Executive Summary 3–5, Architecture 7, Process Flow diagrams 18–21, Closing 31) keep their current visual treatment.

---

### Layout Pattern for Screenshot Slides

```text
┌─────────────────────────────────────────────┐
│ Slide Title (navy, 32pt)                    │
│ ─────                                        │
│  ┌──────────────┐   ┌──────────────────┐   │
│  │              │   │                  │   │
│  │  Bullets /   │   │   App Screenshot │   │
│  │  Key points  │   │   (rounded,      │   │
│  │              │   │    drop shadow)  │   │
│  └──────────────┘   └──────────────────┘   │
│ Footer: Sharvi AI PM Suite • Page X         │
└─────────────────────────────────────────────┘
```

Screenshots get a 1px navy border + soft shadow to feel like product chrome.

---

### Technical Details

- **Capture tool**: `browser--navigate_to_sandbox` + `browser--screenshot` for each route at 1920×1080. Brief login as Admin demo user once at the start.
- **Storage**: `/tmp/pm_shots/<route>.jpg`, downsized to ~1200px wide with `nix run nixpkgs#imagemagick` to keep pptx size reasonable.
- **Generation script**: `/tmp/build_pm_deck.js` (updated), `npm i -g pptxgenjs`, embed images as `data:image/jpeg;base64,...`.
- **QA**: Convert the new pptx to PDF via LibreOffice, render every page with `pdftoppm`, visually inspect each slide for overlap/cut-off; iterate until clean.
- **Output**: Overwrite `/mnt/documents/Plant_Maintenance_Overview.pptx` and copy to `public/Plant_Maintenance_Overview.pptx` (Help & Support download link is already wired).
- **No code changes** to `HelpSupport.tsx` or any React file.
- **No DB / edge / dependency changes**.
- **Artifact delivery**: re-emit `<lov-artifact path="Plant_Maintenance_Overview.pptx" mime_type="application/vnd.openxmlformats-officedocument.presentationml.presentation">`.
