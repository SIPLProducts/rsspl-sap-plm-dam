# Deploying DAM to QAS

A deployment has three parts. Copying `dist` alone updates only the screens.

| Part | Where it lives on QAS | How it is updated |
| --- | --- | --- |
| Screens | `/opt/business-applications/DAM/Quality/Frontend/dist` | Copy the new `dist` |
| Login service | `volumes/functions/sap-login/index.ts` in the QAS backend Compose directory | Copy `deploy/qas-offline/functions/sap-login/index.ts`, restart `functions` |
| API settings | QAS database, table `sap_api_configs` | Applied by the app from the configuration release inside `dist` |

Nothing here touches Production, and no step copies DEV hosts, SAP clients, credentials or middleware settings to QAS.

## Before building

1. If APIs were changed in DEV since the last release: DEV > API Settings > **Download release file**, and save it over `src/config/sapConfigRelease.json` in the downloaded project.
2. Use the QAS `.env` (QAS backend address and key) for the build.
3. Check the release and the login rules, then build:

```bash
npm install
npm run verify:sap-release   # must pass; a broken release stops here
npm run build
grep -o "Configuration release" dist/assets/*.js | head -n 1   # proves this build has the release panel
```

## One time only: release log on the QAS database

Run `deploy/qas/01_release_log.sql` in the QAS SQL editor as the database owner (whole file, nothing highlighted). It is safe to rerun and its setup is transactional. It reuses the existing `public.app_role` and `public.user_roles`, installs the self-only `has_role` check, and creates the release history table and restricted policies; it changes no existing users, role assignments or API settings. Authenticated admins can insert history attributed to themselves; authenticated admins and users with the existing `user` role can read it. Anonymous access is denied. Until setup is complete, the app does not apply releases by itself; the **Apply release** button still works.

Read-only verification queries are included as comments at the end of the script. Run them separately after setup. A dummy-ID result of `false` only checks the helper, not the table policies. Test reads with actual authenticated admin/user sessions; an empty history table normally returns no rows. SQL-editor owner queries bypass RLS and cannot establish authenticated access. The transaction covers this setup script only, not the application's separate API configuration writes.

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

3. API settings: open QAS, sign in as Admin, open **API Settings**. The release in this build is compared with QAS and applied once: missing APIs are added, different ones updated. Nothing is deleted or switched on/off. Hard-refresh the browser afterwards.

## Checks after deployment

On QAS > API Settings, the **Configuration release** box must show:

- "All N released APIs match."
- "Login service is up to date and uses /pr/login/login."

If it shows something else, the text names the cause:

| Text | Meaning | Action |
| --- | --- | --- |
| "The login service on this server is older than this app" | `sap-login/index.ts` on QAS was not replaced or `functions` was not restarted | Repeat step 1 |
| "The login service cannot read this environment's API settings (...)" | The functions container's database address or service key does not match the QAS database | Fix `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` of the `functions` service, restart it |
| "The login service read 0 APIs ..." | The functions container reads a different (empty) database than the one shown in the QAS SQL editor | Point the `functions` service at the QAS database |
| "The login service has no middleware address" | Neither `SAP_MIDDLEWARE_URL` nor Middleware Configuration is set | Set one of them |
| "N switched off here" / "N saved only here" | QAS-only choices the release leaves alone | Review in **Details** |

Then sign in on `/login` with a QAS SAP user, and open Work Orders, Notifications, Equipment, Functional Locations, Order Confirmation, Measuring Documents, Calibration, Gate Pass / Requisition Letter and User Management once each.

## Rollback

- Screens: restore the previous `dist_<date>` folder.
- Login service: copy the `.bak` file back and restart `functions`.
- API settings: a release only adds and updates; import the previous release file (API Settings > **Import release file**) to return to it.
