## Goal
Across every screen in the app, the **Plant** dropdown should display only one option: **`1710`** (no 1000 / 2000 / 3000 entries, no "All Plants" option, default selected to 1710).

## Scope (Plant dropdown locations)

UI dropdowns to update:
1. `src/pages/kpi/KpiFilterPanel.tsx` — replace 1000/2000/3000 SelectItems with single `1710`.
2. `src/pages/CreateWorkCentre.tsx` — Plant select.
3. `src/pages/CreateNotification.tsx` — Plant select(s).
4. `src/pages/CreateWorkOrder.tsx` — Plant / Planning Plant selects.
5. `src/pages/CalibrationDue.tsx` — Plant filter.
6. `src/pages/Dashboard.tsx` — Plant global filter.
7. `src/pages/InventoryPages.tsx` — Plant select(s).
8. `src/pages/PlanningPages.tsx` — Plant select(s).
9. `src/pages/UserRoleManagement.tsx` — Plant select.
10. `src/pages/kpi/BreakdownFrequency.tsx`, `EquipmentAvailability.tsx`, `MTBFReport.tsx`, `MTTRReport.tsx`, `MaintenanceCostReport.tsx`, `SpareLifeReport.tsx` — Plant filters (most use `KpiFilterPanel`, but any local Plant SelectItem is also updated).
11. `src/pages/WorkCentres.tsx` — Plant filter Select (derived from data; will display `Plant 1710` only after data update).
12. `src/pages/EquipmentPage.tsx`, `FunctionalLocations.tsx`, `Notifications.tsx`, `WorkOrders.tsx`, `MeasuringPoints.tsx`, `MeasuringDocuments.tsx` — any Plant filter dropdowns reduced to `1710`.
13. `src/components/layout/HeaderBanner.tsx` — change the "Plant 1000 - Main" label to `Plant 1710`.

Default value for any Plant Select will be set to `"1710"` so it appears pre-selected.

## Mock data (so list/filter screens reflect 1710)
In `src/data/mockData.ts`, replace every `Plant`, `MaintenancePlant`, `PlanningPlant` value (`'1000'`, `'2000'`, `'3000'`) with `'1710'`. This keeps tables/charts consistent with the dropdown change without altering any logic.

## Out of scope
- No changes to business logic, SAP API call shape, table columns, charts, routes, or styling.
- No changes to non-Plant dropdowns (Category, Control Key, Work Center, etc.).
- Backend / edge functions untouched.

## Technical notes
- Pure presentation/data edits. Replace `SelectItem` lists with a single `<SelectItem value="1710">1710</SelectItem>`. Remove "All Plants" entries and set the Select's default `value` / `defaultValue` to `"1710"`.
- For filters derived dynamically from `mockWorkCentres`/`mockData` (e.g. WorkCentres page), the mock-data update naturally collapses options to just `1710`.
