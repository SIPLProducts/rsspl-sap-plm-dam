# SAP Systems tab — match SAP Connectivity reference design

Restyle the **SAP Systems** tab of API Settings so it looks like the reference (NFA Portal "SAP Connection" panel). Presentation only — no changes to endpoints, navigation, resolution logic, or saved data.

## New layout

One full-width card, no left-hand system list column:

```text
┌──────────────────────────────────────────────────────────────┐
│ [db icon] SAP Connection                  [ Test connection ]│
│ Base URL and technical-user credentials for the active SAP    │
│ system. Endpoints storing a relative path inherit this Base   │
│ URL automatically — switching DEV → QAS is a one-field change.│
│                                                              │
│ Environment            │ SAP Base URL                        │
│ [ DEV ▾ ]              │ [ http://10.200.1.2:8000 ]          │
│                                                              │
│ SAP Username           │ SAP Password  [SET]                 │
│ [ sipl_qm ]            │ [ •••••• (leave blank to keep) ]     │
│                                                              │
│ + Add another system                   [ Save SAP connection ]│
└──────────────────────────────────────────────────────────────┘
```

- Saved systems become a compact chip/segmented row above the fields (environment name, active check), so multi-system switching is preserved without the sidebar list.
- Two-column grid on desktop, single column on mobile; generous field spacing and larger section heading to match the reference.
- Password field shows a **SET** badge when a value is already stored and the placeholder "•••••••• (leave blank to keep)"; leaving it blank keeps the existing password.
- Footer row: "+ Add another system" (text button, left) and "Save SAP connection" (primary with save icon, right). Delete moves to a subtle action on the selected system chip.
- "Test connection" button in the card header (uses the existing test path already available on the page).
- Display Name, SAP Client and Description stay, placed under a collapsible "Advanced" area so the primary panel matches the reference density.

## Technical notes

- Only `src/components/sap/SapSystemsTab.tsx` is rewritten; `SapIntegration.tsx` keeps calling it with the same `onChanged` prop.
- Same helpers as today: `fetchSapSystems`, `upsertSapSystem`, `deleteSapSystem`, `getActiveSapSystem`, `setActiveSapSystem`.
- Blank-password-keeps-existing handled in the component before calling `upsertSapSystem` (falls back to the loaded system's password).
- Semantic tokens and shadcn components only; no hardcoded colors.

## Out of scope

- APIs tab, Middleware tab, endpoint editor, sidebar/navigation.
- Any change to how SAP calls resolve configuration.
