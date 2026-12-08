# Remove the remaining duplicate APIs and stop them coming back

## Why they are still showing
- No new copies were added after the last fix. The newest duplicate is from 1 December.
- The copies you see are the ones the last cleanup kept on purpose. Their settings differ slightly, so they were marked "Duplicate name" and not deleted. 20 names are affected, such as Create Work Order, Create Notification, the Gate Pass Create/Approve/Reject entries, RL Create/Approve/Reject/Revoke and the Class Master entries.
- **How they were made:** on 19 November and again on 1 December, API Settings opened while the saved list could not be read. This can happen when the sign-in is not ready yet, because the server then sends back an empty list instead of an error. The page took this to mean "no APIs saved" and added the whole default set again, next to your real APIs.

## What will change
1. **Keep one entry per API (name + method)**
   - Keep your real API: the one that is Active, has a real SAP address and was edited by you most recently. If these are equal, keep the oldest.
   - Examples:
     - Create Work Order keeps the `/dam/workorder/order` entry. The unused OData one is removed.
     - Create Notification keeps your fully mapped entry.
     - For Gate Pass, the active `/dam_form_apis/rgp/gatepass` entries stay. The empty Inactive placeholders are removed.
   - Every removed entry is saved to the same backup first, so it can be restored.
2. **Stop the re-adding for good**
   - The full default set is added only when the list really is empty, never when the list could not be read.
   - This means: the user is signed in as an admin, and the read succeeded. A second check of the database also returns zero APIs.
   - The database will refuse a second API with the same name, method and system.
3. The "Duplicate name" badge stays as a warning if a duplicate ever appears again.

## What stays the same
Every API address, body, field mapping and screen behaviour of the kept entries. Production and Quality stay separate. PR is not touched.

## Technical details
- Data cleanup (run_sql): rank each group by `(lower(name), method, system)` in this order: status='Active' first, non-empty endpoint_path first, `updated_at > created_at` first, latest updated_at, then created_at. Copy rows with rank > 1 into `sap_api_configs_dedup_backup` with kept_id, then delete them.
- Migration: a unique index on `(lower(name), method, system)`.
- `SapIntegration.tsx`: only seed the full default set when `supabase.auth.getSession()` has a user, `has_role` admin is true, and a head count query returns 0. The partial "missing defaults" step already skips existing name+method+address. Change that check to name+method so it matches the new index.
- `bulkInsertSapConfigs`: change the identity key to name+method+system.
- Test: seeding does not happen when the read returns empty while the user is not signed in or is not an admin.
