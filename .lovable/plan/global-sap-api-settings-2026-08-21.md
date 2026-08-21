# Global SAP / API Settings

Rework the API Settings screen into a three-tab global configuration console matching the reference screens, and make every SAP call inherit connection details from that global configuration instead of per-endpoint copies.

## Screen structure

Single page at `/sap-integration`, with the page header ("SAP API Settings" + subtitle) and three tabs:

1. **APIs** — card grid of registered endpoints (name, module/system badge, auth badge, Active/Inactive status, last-synced text) with a "New endpoint" button, plus Edit / Test / Delete on each card.
2. **SAP Systems** — the global SAP connection: Environment (DEV/QAS/PRD…), SAP Base URL, SAP Username, SAP Password (masked, "leave blank to keep", SET indicator), "Add another system", "Save SAP connection", and "Test connection".
3. **Middleware Configuration** — Connection Mode, Deployment Mode, Middleware Port, Node.js Middleware URL, Proxy Secret / Password (masked with SET indicator), "Save middleware settings" and "Test middleware".

## Endpoint editor

Opened from an API card (detail view with Back + "Test connection"), tabs: Details, Request, Response, Credentials, Scheduler-free (kept: Test API), Connectivity.

- **Details**: Name, Module, Description, Endpoint Path or URL (relative path inherits the selected system's Base URL; absolute `http(s)://` still accepted), SAP system dropdown (populated from the systems saved in tab 2), HTTP method, Auth type.
- **Request**: request headers key/value rows, query parameters, JSON body template.
- **Credentials / Connectivity**: by default "Inherit from active SAP system / middleware"; explicit per-endpoint override only if switched off.

## Global behaviour

- Endpoints no longer need their own host, credentials or proxy secret. At call time the resolver merges: endpoint definition + active SAP system (base URL, client, user/password) + middleware settings (proxy URL, secret, timeout).
- Switching the active environment in **SAP Systems** changes every screen's target SAP instantly, no per-endpoint edits.
- All existing consumers (Notifications, Work Orders, Equipment, Functional Locations, Stock, PR, Order Confirmation, Planning) keep calling `findActiveConfig` / `getActiveConfigs` — those helpers return fully resolved configs, so no page-level changes beyond compile fixes.

## Technical notes

- New `sap_systems` and `sap_middleware_settings` tables in the backend (with RLS + grants matching the existing public policies on `sap_api_configs`), each mirrored to localStorage exactly like `sapConfig.ts` does today, so synchronous readers keep working.
- `src/lib/sapConfig.ts` gains `loadSapSystems/upsertSapSystem/deleteSapSystem`, `loadMiddlewareSettings/saveMiddlewareSettings`, and a `resolveConfig(cfg)` used inside `findActiveConfig`, `getActiveConfigs`, `buildSapUrl` and `callSapViaProxy`.
- Existing per-config `baseUrl` / `username` / `password` / `connectionMode*` values are used as fallback when no global system/middleware record exists, so nothing breaks before the new records are filled in.
- `src/pages/SapIntegration.tsx` is split into `components/sap/ApisTab.tsx`, `SapSystemsTab.tsx`, `MiddlewareTab.tsx`, and `EndpointEditor.tsx` to keep files manageable.
- Styling stays on existing semantic tokens and shadcn components; no hardcoded colors.

## Out of scope

- Scheduler/sync automation shown in the reference (only the "last synced" label is displayed).
- Changing the middleware code in `middleware/`.
