

## Persist SAP API Configurations to Lovable Cloud

Right now, every API configuration on the **SAP Integration** page is saved only to the browser's `localStorage`. That means:
- Configs disappear if the browser cache is cleared
- Configs are not shared across devices/users
- A new browser shows only the seed defaults

We'll move the storage to the **Lovable Cloud backend database** so all saved APIs persist centrally and are available from any browser/device.

---

### What changes for the user

- Open **SAP Integration** → add/edit/delete an API → it's saved to the cloud database immediately.
- Open the same page from a different browser → all saved configs appear.
- Toggling Active/Inactive, editing fields, credentials, connection mode — all persist.
- A small loading spinner appears while configs are fetched on first load.
- A subtle "Saved to cloud" toast confirms each save.

LocalStorage continues to be used as a **fast cache** so other pages (Notifications, Equipment, etc.) that call `findActiveConfig(...)` keep working with zero changes.

---

### Technical Details

**1. New database table** `sap_api_configs` (via migration):

| Column | Type | Notes |
|---|---|---|
| `id` | uuid (PK) | |
| `name`, `description` | text | |
| `base_url`, `endpoint_path` | text | |
| `method`, `auth_type`, `sap_client`, `timeout` | text | |
| `connection_mode`, `connection_mode_url`, `connection_mode_password` | text | |
| `username`, `password` | text | demo creds |
| `status` | text (`Active`/`Inactive`) | |
| `fields` | jsonb | array of field mappings |
| `response_preview` | text | |
| `created_at`, `updated_at` | timestamptz | auto |

**RLS**: Public read + public write policies (matches the current demo/no-auth architecture — these are demo configs already exposed via localStorage). If the user later adds auth, we can tighten this.

**2. Update `src/lib/sapConfig.ts`**
- Add async `fetchSapConfigs()` → reads from Supabase, falls back to localStorage on error.
- Add async `upsertSapConfig(cfg)` and `deleteSapConfig(id)` → write to Supabase + mirror to localStorage.
- Keep existing sync `loadSapConfigs()` / `findActiveConfig()` working from the localStorage cache so the rest of the app needs no changes.
- Add a one-time hydration helper that pulls cloud → cache on app start.

**3. Update `src/pages/SapIntegration.tsx`**
- On mount: `await fetchSapConfigs()` to load from cloud (with loading state).
- `saveConfig()`: call `upsertSapConfig()` instead of just localStorage.
- `confirmDelete()`: call `deleteSapConfig()`.
- `toggleStatus()`: call `upsertSapConfig()` for the changed row.
- Seed defaults are inserted to the DB on first load if the table is empty.

**4. App-wide hydration**
- In `src/App.tsx`, fire-and-forget `fetchSapConfigs()` on mount so the localStorage cache is fresh for pages like Notifications/Equipment that read configs synchronously.

```text
Browser A ─ save ──► Supabase (sap_api_configs) ◄── load ─ Browser B
                       │
                       └─► localStorage cache (sync reads from other pages)
```

