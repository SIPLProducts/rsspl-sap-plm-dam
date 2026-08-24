# SAP Systems tab — match the SAP Connectivity reference

Restyle the **SAP Systems** tab of API Settings so it looks like the second reference screen (NFA Portal → SAP API Settings → SAP Systems).

## Layout changes

- Drop the 300px left "SAP Systems" list column. The tab becomes a single full-width **SAP Connection** card.
- Card header: database icon + "SAP Connection" title, with a **Test connection** button aligned to the top-right of the card.
- Helper text under the title: Base URL and technical-user credentials for the active SAP system; endpoints storing a relative path inherit this Base URL automatically, so switching DEV → QAS is a one-field change.
- Two-column field grid, in this order:
  - Environment (select) | SAP Base URL
  - SAP Username | SAP Password (with a small **SET** badge next to the label when a password is already stored, and placeholder "•••••••• (leave blank to keep)")
- Footer row: **+ Add another system** on the left (ghost button, starts a blank system), **Save SAP connection** on the right (primary, with save icon).
- Saved systems that already exist are reachable through a compact row of environment chips above the grid, so multiple systems remain manageable without the sidebar list; the active one is highlighted, and Delete stays available for the selected system.
- Display Name, SAP Client and Description move into a collapsible "Advanced" section so the main form matches the reference's four fields.

## Behaviour

- All existing logic stays: fetch/upsert/delete systems, active-system switching, blank password keeps the stored one.
- **Test connection** runs a lightweight GET through the resolved middleware/proxy config for the selected system and toasts success or the error text.
- No database or resolution-logic changes.

## Technical notes

- Edits confined to `src/components/sap/SapSystemsTab.tsx` (presentation), reusing `fetchSapSystems`, `upsertSapSystem`, `deleteSapSystem`, `getActiveSapSystem`, `setActiveSapSystem` from `src/lib/sapConfig.ts`.
- Test connection uses the existing proxy helper in `src/lib/sapConfig.ts`; no new dependencies.
- Styling uses existing semantic tokens and shadcn components only — no hardcoded colors.
