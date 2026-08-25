# Update API Details tab to match reference image

## Goal
Restyle the **API Details** tab in the API Settings screen so it matches the first reference image: only the fields shown in the reference are kept in the Details tab, and extra fields are removed from that tab without losing their data or functionality.

## What will change

### 1. Data model
- Add an optional `module` column to `public.sap_api_configs`.
- Update `SapApiConfig` / `ApiConfig` types and the Supabase persistence mapping in `src/lib/sapConfig.ts` so the new field is saved and loaded correctly.
- Existing records keep their current values; `module` defaults to empty or a sensible fallback.

### 2. API Details tab layout (`src/pages/SapIntegration.tsx`)
Rearrange the form into the exact field order and widths from the reference image:
- **Name** — half-width
- **Module** — half-width dropdown (e.g. Common, Plant Maintenance, Inventory, Reports, KPI, Other)
- **Description** — full-width textarea
- **Endpoint Path or URL** — full-width input with the helper text "Use a relative path (starting with /) to inherit the host from the selected SAP system — the SAP client is appended automatically. A full http(s):// URL is also accepted."
- **SAP system** — full-width dropdown populated from the configured SAP Systems (DEV / QAS / PRD labels)
- **HTTP method** — half-width dropdown
- **Auth type** — half-width dropdown

Fields that currently appear in API Details but are **not** in the reference image will be removed from this tab only:
- Base URL (already available in the global SAP Systems tab; an optional per-endpoint override can stay in the **Settings** tab if needed)
- SAP Client (move to / keep in **Settings** tab)
- Timeout (move to / keep in **Settings** tab)
- Connection Mode, Connection Mode URL, Connection Mode Password (move to / keep in **Settings** tab)

Tab labels will not be renamed; only the Details tab field layout is affected.

### 3. Styling
- Use the same card/container, label, and spacing style already present in the page.
- Keep `sm:grid-cols-2` for two-column rows and `sm:col-span-2` for full-width rows.
- Preserve dark mode and theming by using shadcn/ui components and Tailwind utility classes, no hardcoded colors.

## What will NOT change
- No other tabs are renamed or removed.
- No navigation, sidebar, or routing changes.
- No changes to SAP API calling logic or other screens that consume `sap_api_configs`.
- Existing data in `base_url`, `sap_client`, `timeout`, `connection_mode`, `connection_mode_url`, `connection_mode_password` remains intact; those fields are only moved out of the Details tab.

## Verification
- Open the API Settings screen and edit an API config.
- Confirm the Details tab shows exactly the fields listed above in the reference layout.
- Confirm saving preserves values and the Module field is persisted.
- Take a Playwright screenshot and compare with the reference image.
