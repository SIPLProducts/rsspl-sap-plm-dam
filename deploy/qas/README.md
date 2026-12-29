# Deploying DAM to QAS

A deployment separates screens, backend services and QAS-owned settings. Copying `dist` alone updates only the screens.

| Part | Where it lives on QAS | How it is updated |
| --- | --- | --- |
| Screens | `/opt/business-applications/DAM/Quality/Frontend/dist` | Copy the new `dist` |
| Login service | `volumes/functions/sap-login/index.ts` in the QAS backend Compose directory | Copy `deploy/qas-offline/functions/sap-login/index.ts`, restart `functions` |
| Role service | `volumes/functions/user-management-roles/index.ts` | Copy the matching offline bundle, restart `functions` |
| API settings | QAS database, table `sap_api_configs` | Managed independently in QAS API Settings; never synchronized by `dist` |

Nothing here touches Production, and no step copies DEV hosts, SAP clients, credentials or middleware settings to QAS.

## Before building

1. Use the QAS `.env` (QAS backend address and key) for the build.
2. Check the login rules, then build:

```bash
npm install
npm run verify:sap-login
npm run build
```

Configuration release controls and automatic syncing have been removed. Deploying the screens does not copy or update API settings between environments. The old release-log setup is not required; do not run `01_release_log.sql` for this deployment. Existing release-history data and permissions are left untouched.

## Each deployment

1. Login and role services (only when `deploy/qas-offline/manifest.json` shows new service checksums):

```bash
# Set DAM_REPO to the actual path of the updated repository on this server.
: "${DAM_REPO:?Set DAM_REPO to your updated repository path}"
cd /opt/business-applications/DAM/Quality/Supabase
# Confirm this is the QAS-only functions service before continuing.
docker compose ps functions
umask 077
BACKUP="$(mktemp -d /root/dam-qas-functions.XXXXXX)"
for name in sap-login user-management-roles; do
  if test -d "volumes/functions/$name"; then
    cp -a "volumes/functions/$name" "$BACKUP/$name"
  fi
  mkdir -p "volumes/functions/$name"
  cp "$DAM_REPO/deploy/qas-offline/functions/$name/index.ts" "volumes/functions/$name/index.ts"
done
printf 'Private backup: %s\n' "$BACKUP"
sha256sum volumes/functions/{sap-login,user-management-roles}/index.ts
docker compose restart functions
docker compose ps functions
docker compose logs --tail=50 functions
```

2. Screens:

```bash
scp -r dist root@10.150.1.126:/opt/business-applications/DAM/Quality/Frontend/
ssh root@10.150.1.126 'chmod -R 755 /opt/business-applications/DAM/Quality/Frontend/dist && systemctl reload nginx'
```

3. API settings: verify the QAS environment's existing settings in **API Settings**. If an API needs an approved change, edit it in QAS separately. Opening this page does not apply a DEV configuration release. Existing missing-default seeding is separate and unchanged.

## Checks after deployment

- API Settings shows **APIs**, **SAP Systems**, and **Middleware Configuration**, without a Configuration release card or release buttons.
- Existing API templates, active/inactive choices, SAP hosts, clients, credentials and middleware settings remain QAS-owned.
- When updating these services, confirm both checksums against `deploy/qas-offline/manifest.json`, restart `functions`, and inspect its logs.

Then sign in on `/login` with a QAS SAP user, and open Work Orders, Notifications, Equipment, Functional Locations, Order Confirmation, Measuring Documents, Calibration, Gate Pass / Requisition Letter and User Management once each.

## Rollback

- Screens: restore the previous `dist_<date>` folder.
- Services: restore the two directories from the private backup; if `user-management-roles` was absent before, remove only that newly added directory. Restart `functions`.
- API settings: screen deployment does not modify them. Restore any separately approved settings change from its environment-specific backup.

## Verification for this service update

Compare the two QAS SHA-256 outputs with `deploy/qas-offline/manifest.json` from the updated repository. Matching files alone do not prove a running worker reloaded; restart `functions`, then use **API Settings** to check the login service (expected contract **3**, readable settings) and sign out/in with an approved QAS SAP account.

Verify Admin still works and an assigned non-admin role can open User Management and create/edit/delete a disposable test role. Verify a role without that assignment cannot perform changes. Use only QAS test data. Keep existing `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SAP_MIDDLEWARE_URL` in the functions environment; do not print or replace their values. No migration, router replacement, database reset or frontend rebuild is required by this package-only update.
