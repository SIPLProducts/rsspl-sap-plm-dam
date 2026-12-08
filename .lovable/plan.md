# Fix duplicate APIs and repeated calls in API Settings

## What is wrong today (checked in the database)
- The saved API list has the same API stored 2 to 4 times. Examples: RL Create, RL Display, RL Approve/Reject/Revoke/Report (4 each); Create Work Order, Get Notifications, Create Equipment, most Gate Pass and Class Master APIs (3 each).
- Most copies were added in two batches (19 Nov and 1 Dec). They came from the "add missing default APIs" step that runs every time API Settings opens. When the page loads twice at once (or in two tabs), both runs add the same defaults.
- The saved API list is also read from the server several times when the app starts: once by the app, once by the sign-in check, and once by the API Settings page. Many screens then read it again for each action.

## What will change
1. **One-time cleanup of exact copies**
   - For each API, copies that match exactly (same name, method, address, system and body template) are merged into one. The oldest one is kept, because screens already use it.
   - Copies that differ in any setting are not deleted. Examples: the newer RL Create with WEB_USER, and the older OData "Create Work Order". The list marks them "Duplicate name" so an admin can choose which one to keep.
2. **No new copies**
   - The add-missing-defaults step runs only once, even if the page loads twice.
   - Before adding a default API, it checks again for one with the same name, method and address.
   - The database refuses a second exact copy (same name, method, address and system).
3. **Each API shown once**
   - API Settings lists each saved API once, even if its local copy has stale duplicates.
4. **Fewer repeated reads**
   - Reads of the API list, SAP systems and Middleware settings that start at the same time share one request. A list read within the last few seconds is reused.
   - Saving, deleting or switching system always reads fresh data.
   - SAP calls themselves (Create, Change, Display, F4 and so on) still run exactly once per button press, like today.

## What stays the same
- Every required API, its address, body, fields, validation and business rule.
- How each screen finds its API.
- Production and Quality stay separate. PR is not touched.

## Technical details
- Migration: delete rows in `sap_api_configs` that match on (name, method, endpoint_path, coalesce(system,''), body_template, body_root_key, fields), keeping the row with the earliest created_at. Then add a unique index on (lower(name), method, endpoint_path, coalesce(system,'')). Before deleting, store the removed rows in a backup table `sap_api_configs_dedup_backup` so they can be restored.
- `src/lib/sapConfig.ts`: an in-flight promise and a short cache (about 3 s) for `readSapConfigs`, `readSapSystems` and `readMiddlewareSettings`. `upsertSapConfig`, delete and bulk insert clear the cache. `bulkInsertSapConfigs` skips rows whose (name, method, endpoint) already exist.
- `src/pages/SapIntegration.tsx`: a module-level lock so the seed/missing-defaults step runs once per session. Dedupe the shown list by id. Add a "Duplicate name" badge for configs that share name and method.
- Tests: the cleanup key keeps exactly one of identical rows and keeps rows that differ. Calls to fetchSapConfigs made at the same time make only one server request. Running the missing-defaults step twice inserts nothing the second time.
- Add an AGENTS.md rule about single-flight config reads and seeding.
