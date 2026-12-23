# Deploying DAM to QAS

A deployment has three parts. Copying `dist` alone updates only the screens.

| Part | Where it lives on QAS | How it is updated |
| --- | --- | --- |
| Screens | `/opt/business-applications/DAM/Quality/Frontend/dist` | Copy the new `dist` |
| Login service | `volumes/functions/sap-login/index.ts` in the QAS backend Compose directory | Copy `deploy/qas-offline/functions/sap-login/index.ts`, restart `functions` |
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

1. Login service (only when `deploy/qas-offline/manifest.json` shows a new `sap-login/index.ts` checksum):

```bash
cd "$QAS_DOCKER_DIR"                      # the existing QAS backend Compose directory
cp -a volumes/functions/sap-login/index.ts /root/sap-login.index.ts.bak
cp /path/to/project/deploy/qas-offline/functions/sap-login/index.ts volumes/functions/sap-login/index.ts
docker compose restart functions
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
- When updating the login service, confirm its checksum against `deploy/qas-offline/manifest.json`, restart `functions`, and inspect its logs.

Then sign in on `/login` with a QAS SAP user, and open Work Orders, Notifications, Equipment, Functional Locations, Order Confirmation, Measuring Documents, Calibration, Gate Pass / Requisition Letter and User Management once each.

## Rollback

- Screens: restore the previous `dist_<date>` folder.
- Login service: copy the `.bak` file back and restart `functions`.
- API settings: screen deployment does not modify them. Restore any separately approved settings change from its environment-specific backup.
