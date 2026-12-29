# QAS offline Edge Function package

This is **self-hosted QAS deployment material**, not a change to the running Lovable Cloud functions or the frontend. No Production settings, credentials, databases, or containers are modified.

## Login address and this update

The refreshed package includes `sap-login` **contract 3** and the new `user-management-roles` service for server-verified non-admin role reads and changes. No database migration is added by this package.

SAP ABAP confirmed `/pr/login/login` for Login and User Management. The login service uses an active POST `/pr/login/login` row with a `LOGIN` request template; a saved `/dam/login/login` row is used only when no `/pr` row exists. A failed request is never replayed against the other address.

This build of `sap-login` also (1) reports a failed settings read as such instead of "No active Login API", (2) says how many APIs it read from its database, and (3) answers a version check that API Settings shows as "Login service is up to date". An older copy on QAS shows as "older than this app".

For an existing installation with the bundled jose router already working, back up and replace **only `volumes/functions/sap-login/index.ts`** and add **`volumes/functions/user-management-roles/index.ts`** from their matching `deploy/qas-offline/functions/` directories, then restart the QAS `functions` service. Leave the existing router, jose, Compose and environment unchanged. See `deploy/qas/README.md` for the full QAS deployment order.

## What is fixed locally

The repository contains standalone bundles for `sap-login`, `user-management-roles`, `demo-admin-session`, `sharvi-ai`, and the complete `jose` JWT library. They have **no external module imports**. The build pins library versions in `package.json` and `bun.lock`, includes their transitive dependencies and license notices, and records SHA-256 checksums in `manifest.json`.

The supplied QAS router imports `jsr:@panva/jose@6` on its first line, matching the failed metadata download in the logs. Your Compose section uses `supabase/edge-runtime:v1.76.2`, container `dam-qas-edge-functions`, a common functions mount, and a separate `main/events` worker. The actual server files are not stored here. The repository's root Compose file is for DAM middleware, **not** the self-hosted backend; do not replace either Compose stack with an invented template.

The staging tool takes your **actual QAS main directory**, retaining its local helper files, authentication configuration and `EdgeRuntime.userWorkers.create` dispatch. It replaces exactly one `jsr:@panva/jose@6` import with `../_vendor/jose.js`. It refuses unexpected versions or other remote imports. It does not rewrite your router or change `VERIFY_JWT`.

**Correction to the earlier proposal:** do not use the hand-written HS256 router. Signature verification alone does not validate expiry/not-before claims; allowing missing authorization headers would weaken authentication, and dynamically importing `Deno.serve` functions is not the isolated Edge Runtime dispatch contract. This package keeps the proven JWT library, including HS256/ES256/RS256 support, instead.

## Local development validation

Requires Bun, Node.js, Python 3, and Deno. Packaging needs internet only on the development machine; QAS does not need package-registry access.

```bash
bun install --cwd deploy/qas-offline --frozen-lockfile
node deploy/qas-offline/bundle.mjs
node --test deploy/qas-offline/offline.test.mjs
bunx vitest run src/test/sapLogin.test.ts --maxWorkers=2
```

The offline tests start Deno with an empty cache, `--no-remote`, `--no-npm`, `--cached-only`, and **no network permission**. They test signature/expiry/not-before rejection, local asymmetric keys, input validation, and an active SAP login reply through controlled settings/middleware responses. A test-only reference matching your supplied router's authentication/dispatch structure verifies missing/expired/malformed-token rejection, valid JWT dispatch, limits and gateway compatibility. Logging/memory helpers and Edge Runtime workers are stubbed for these tests; fixtures must never be installed on QAS. Only fake test credentials enter that subprocess. These are local controlled tests, **not evidence of successful real QAS login**.

`sharvi-ai` uses the built-in `Deno.serve` adapter only in its generated bundle; its current `serve(handler)` invocation retains port 8000. Its business AI request still needs access to the AI service. Likewise login needs access to QAS's database/API and internal SAP middleware. Offline dependency loading does not mean those services can be disconnected.

Run the offline suite for the current package; it checks login contract 3, non-admin application sessions, role read/write authorization, worker startup, JWT validation and staged checksums. The real preview login screen was also tested against the bundled handler with controlled settings and SAP replies: invalid password was rejected, valid input reached the dashboard with the expected user/plant/role, with no page errors or live SAP writes. Independent code review found no retained defects. Neither QAS nor Production was deployed or modified.

## Stage using your actual QAS router

After pulling the tested repository changes on QAS, run from the repository root. Set `QAS_DOCKER_DIR` to the **existing QAS backend Compose directory** and `DAM_REPO` to this repository. These are path variables, not secrets.

```bash
export DAM_REPO="$PWD"
# Set this to your existing QAS backend directory, not DAM's middleware directory:
export QAS_DOCKER_DIR=/path/to/existing/qas/backend/docker
export QAS_STAGE="$(mktemp -d /tmp/dam-qas-stage.XXXXXX)/functions"
python3 "$DAM_REPO/deploy/qas-offline/prepare.py" \
  --main-dir "$QAS_DOCKER_DIR/volumes/functions/main" \
  --output "$QAS_STAGE"
diff -ru "$QAS_DOCKER_DIR/volumes/functions/main" "$QAS_STAGE/main"
```

Expected diff: **only the jose import**. `diff` normally returns 1 for that difference. If staging rejects your router, supply its source/local helpers for review; do not remove JWT validation, ignore unsupported imports, or alter the image to force deployment.

## Target-runtime check before installing

Keep the supplied `supabase/edge-runtime:v1.76.2` image, `./volumes/functions:/home/deno/functions:z` mount, `deno-cache:/root/.cache/deno` volume, existing `api-gw` dependency and 9000-port health check. **Keep `--event-worker /home/deno/functions/main/events`**, `--main-service /home/deno/functions/main`, and the 150000ms idle timeout. No Compose correction is needed for the bundled jose path. The cache may remain but these five artifacts do not rely on it. Check `main/events` and its helpers for additional imports; the staging audit includes the entire main directory. Confirm `deno.jsonc` does not remap the new relative import or bundles. Preserve existing environment, gateway JWT/API-key policy, resource limits, ports, health checks and user.

For a cold offline check on a **local Docker development machine**, preload the exact image while internet is available, then run the helper against your staged actual main directory (including `events`). It creates a disposable container with `--network=none`, no host ports, read-only staged files, fake keys and no shared Deno cache. It tests main/event startup, login validation, all four workers' preflight and missing-auth rejection, then removes only its own container.

```bash
# Development machine only; image download is not needed on QAS if already present.
docker pull supabase/edge-runtime:v1.76.2
python3 "$DAM_REPO/deploy/qas-offline/docker_smoke.py" --functions-dir "$QAS_STAGE"
```

For full login, additionally use a disposable local stack/network with test database and middleware replies, blocking only outbound internet. The sandbox used here has Deno but no Docker, so actual QAS Edge Runtime compatibility remains a required deployment gate.

Do not globally disable `VERIFY_JWT` to make login work. A signed-out `sap-login` request can still carry the frontend's configured public key; its acceptance depends on your gateway/router version. Preserve that policy, and separately check legitimate public-key login and protected-function rejection. Do not expose `demo-admin-session` to a wider audience than the existing installation permits.

## Install on QAS only, after review and local Docker validation

These commands are **manual**, not run by the packaging scripts. First confirm that the selected Compose project is QAS and its functions container is `dam-qas-edge-functions` (or your verified QAS-only name). Keep backups outside the served function volume, private to the server operator.

```bash
cd "$QAS_DOCKER_DIR"
docker compose ps functions
umask 077
export QAS_BACKUP="$(mktemp -d /tmp/dam-qas-backup.XXXXXX)"
for name in main sap-login user-management-roles demo-admin-session sharvi-ai _vendor; do
  if test -d "volumes/functions/$name"; then
    cp -a "volumes/functions/$name" "$QAS_BACKUP/$name"
  fi
done
# Review the diff first. Preserve the existing main helper files and file permissions.
cp "$QAS_STAGE/main/index.ts" volumes/functions/main/index.ts
mkdir -p volumes/functions/_vendor
cp "$QAS_STAGE/_vendor/jose.js" volumes/functions/_vendor/jose.js
for name in sap-login user-management-roles demo-admin-session sharvi-ai; do
  mkdir -p "volumes/functions/$name"
  cp "$QAS_STAGE/$name/index.ts" "volumes/functions/$name/index.ts"
done
docker compose restart functions
docker compose ps functions
docker compose logs --tail=100 functions
```

No Compose change or persistent package cache is necessary for these bundles. Do not add `chmod 777`, change image tags, replace gateway services, print resolved Compose secrets, or copy Cloud credentials into QAS. Use existing directory ownership/read permissions and keep the current QAS environment values. Verify `SAP_MIDDLEWARE_URL` is reachable **from the functions container**; its loopback address refers to that container, not the Ubuntu host.

Your supplied common functions mount already includes `_vendor`; no additional volume is needed. `SUPABASE_JWKS` is currently commented out: keep it unchanged for this dependency-only fix, but confirm whether your gateway uses asymmetric tokens and supplies the required verification keys before testing those tokens. Do not uncomment it with invented keys or disable verification to bypass a token error.

## Confirm the result

1. Confirm the container stays up, with no repeated bootstrap/DNS/manifest errors and no restarts across several minutes.
2. Exercise each worker with the existing authorized client/gateway; confirm no npm/JSR/Deno package lookups occur on cold first calls and container recreation.
3. Open `http://10.150.1.126:8085/login` and sign in with an approved QAS test account. Confirm the active SAP user and expected plant/role access, then sign out and sign in again.
4. Confirm invalid passwords, inactive SAP users, expired/invalid JWTs and missing authentication on protected functions are still rejected. Do not treat an arbitrary HTTP 200/400 as successful authentication.
5. Record the tested commit, QAS runtime image and results without credentials or login payloads. Keep dependency-registry access blocked during this check.

## Rollback

From the QAS backend directory, restore only the six directories from the private backup; for a directory absent from the backup, remove only the newly created directory of that same name. Review paths before any deletion. Then `docker compose restart functions` and recheck logs. Do not restart or replace the entire stack, modify the database, or touch Production.

## Remaining evidence needed

The main router and Compose section have been supplied and checked. Remaining: actual `logging.ts`, `memory-pressure.ts`, `main/events` source/local helpers, `deno.jsonc`, a passing local v1.76.2 Docker smoke check and one real approved QAS login. They are needed before claiming the server issue is fixed; do not share secret values.