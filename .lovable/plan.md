# Self-Hosted Supabase Runtime — Root Cause and Recovery

Verified against the current official `supabase/supabase` repository (`docker/docker-compose.yml`, `docker/volumes/db/*.sql`, `docker/setup.sh`, `docker/reset.sh`, `docker/utils/generate-keys.sh`, `docker/.env.example`). No changes made to this project.

## What the official init actually does

The `db` service (image `supabase/postgres:17.6.x`) bind-mounts these files:

```text
init-scripts/98-webhooks.sql   <- volumes/db/webhooks.sql
init-scripts/99-roles.sql      <- volumes/db/roles.sql      (sets ALL role passwords)
init-scripts/99-jwt.sql        <- volumes/db/jwt.sql
migrations/97-_supabase.sql    <- volumes/db/_supabase.sql   (CREATE DATABASE _supabase)
migrations/99-realtime.sql / 99-logs.sql / 99-pooler.sql
./volumes/db/data              -> /var/lib/postgresql/data   (PGDATA, bind mount)
db-config (named volume)       -> /etc/postgresql-custom
```

`roles.sql` is the ONLY place `authenticator`, `supabase_auth_admin`, `supabase_storage_admin`, `pgbouncer`, `supabase_functions_admin` get a password:

```sql
\set pgpass `echo "$POSTGRES_PASSWORD"`
ALTER USER authenticator WITH PASSWORD :'pgpass';
```

`_supabase.sql` is the only place the `_supabase` database is created.

Critical property: everything under `/docker-entrypoint-initdb.d` runs **once**, only when PGDATA is empty on container start. The roles themselves ship pre-created inside the image — that is why they exist with `rolpassword = NULL` even though no init script ran.

## Answers

1. **Why initialization stopped** — the init phase either never ran (PGDATA at `./volumes/db/data` was already non-empty on the first successful start) or aborted at the first init script and the container was restarted, after which PGDATA was non-empty and the entrypoint skipped init entirely. Both produce exactly your symptoms: roles present, `rolpassword` NULL, no `_supabase` DB, and `db` reported healthy (the healthcheck is only `pg_isready`).
2. **Was `generate-keys.sh --update-env` sufficient?** It correctly writes `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`, `SECRET_KEY_BASE`, `VAULT_ENC_KEY`, `POSTGRES_PASSWORD`, etc. But it is only read by Postgres **at first initialization**. Rotating `POSTGRES_PASSWORD` after a data directory already exists changes nothing in the database — it is not a live-apply step. No other secret step was missed.
3. **Does `setup.sh` do more?** Yes: installs git/openssl/jq/Docker, sparse-clones `docker/`, copies `docker/*` into a project dir, records `.supabase-version`, prompts for URLs, then runs `utils/generate-keys.sh` **and** the asymmetric API-key util. None of that touches Postgres initialization — so it is not the cause of the failure.
4. **Is `setup.sh` required?** No. Manual clone + `cp .env.example .env` + key generation is officially supported. `setup.sh` is a convenience bootstrapper.
5. **Should Postgres be recreated?** Yes. Init is one-shot and you have no data to preserve. There is no supported "re-run init" path.
6. **Exact safe recreation commands** (run in `/opt/supabase/docker`):

```bash
cd /opt/supabase/docker

# 0. capture the earliest db log first (see item 8) before destroying it
docker logs supabase-db > /root/supabase-db-first-boot.log 2>&1

# 1. stop everything and drop the named volumes (db-config, pgsodium key)
docker compose down -v --remove-orphans

# 2. remove the bind-mounted data dirs recreated by the entrypoint
rm -rf ./volumes/db/data ./volumes/storage

# 3. sanity-check .env BEFORE first boot
grep -E '^(POSTGRES_PASSWORD|JWT_SECRET|ANON_KEY|SERVICE_ROLE_KEY|SECRET_KEY_BASE|VAULT_ENC_KEY|POSTGRES_DB|POSTGRES_PORT)=' .env
#   - POSTGRES_PASSWORD must be non-empty and must NOT contain characters
#     that break the URL-encoded DSNs used by auth/rest/storage (@ : / ? # % &)
#   - .env must be in this same directory (docker compose auto-loads it)
#   - .env.old left by generate-keys.sh is harmless, keep or delete

# 4. first boot: start ONLY the database and watch init run to completion
docker compose up -d db
docker compose logs -f db
#   expect: "running /docker-entrypoint-initdb.d/init-scripts/98-webhooks.sql"
#           ... 99-roles.sql, 99-jwt.sql, then migrations 97-_supabase.sql, 99-*.sql
#           then "database system is ready to accept connections"

# 5. verify BEFORE starting the rest
docker exec -it supabase-db psql -U postgres -c "\l"
docker exec -it supabase-db psql -U postgres -c \
  "select rolname, rolpassword is not null as has_pw from pg_authid \
   where rolname in ('authenticator','supabase_auth_admin','supabase_storage_admin','pgbouncer','supabase_functions_admin');"
#   required: _supabase database present, has_pw = true for all five roles

# 6. only then bring up the full stack
docker compose up -d
docker compose ps
```

If step 5 does not show `_supabase` and five `true` rows, stop — do not start the other services; the init log from step 4 names the failing statement.

7. **Recovery without recreation** — possible but only partially, and not recommended: you would have to manually replay `roles.sql`, `_supabase.sql`, `logs.sql`, `pooler.sql`, `realtime.sql` and any state the entrypoint sets in `/etc/postgresql-custom` (pgsodium root key). Minimum viable patch, if you insist on keeping the cluster:

```bash
cd /opt/supabase/docker
set -a; . ./.env; set +a
docker exec -e POSTGRES_PASSWORD="$POSTGRES_PASSWORD" -e POSTGRES_USER=postgres -i supabase-db \
  psql -U postgres -f /docker-entrypoint-initdb.d/init-scripts/99-roles.sql
docker exec -e POSTGRES_USER=postgres -i supabase-db \
  psql -U postgres -f /docker-entrypoint-initdb.d/migrations/97-_supabase.sql
docker exec -i supabase-db psql -U postgres -d _supabase -f /docker-entrypoint-initdb.d/migrations/99-logs.sql
docker exec -i supabase-db psql -U postgres -d _supabase -f /docker-entrypoint-initdb.d/migrations/99-pooler.sql
docker exec -i supabase-db psql -U postgres -f /docker-entrypoint-initdb.d/migrations/99-realtime.sql
docker exec -i supabase-db psql -U postgres -f /docker-entrypoint-initdb.d/init-scripts/98-webhooks.sql
docker exec -i supabase-db psql -U postgres -f /docker-entrypoint-initdb.d/init-scripts/99-jwt.sql
docker compose restart auth rest realtime storage
```

Since nothing has been deployed yet, option 6 (clean recreate) is the correct choice; treat option 7 as a fallback only.

8. **First failing initialization script** — determine it from the earliest `db` log, not by guessing:

```bash
docker logs supabase-db 2>&1 | head -120
docker logs supabase-db 2>&1 | grep -nE "running /docker-entrypoint-initdb.d|ERROR|FATAL|PANIC" | head -40
```

The entrypoint prints one `running .../<file>` line per script. The last such line before the first `ERROR/FATAL` is the failing script. In this failure mode it is either nothing at all (init skipped — no `running ...` lines exist, which confirms a pre-existing PGDATA) or `init-scripts/98-webhooks.sql`, which runs before `99-roles.sql` and therefore explains passwords never being set. Confirm which from the log before recreating.

9. **Why roles exist without passwords** — the roles are baked into the `supabase/postgres` image template; only `volumes/db/roles.sql` assigns their passwords, and that file lives in `/docker-entrypoint-initdb.d`, which the Postgres entrypoint skips whenever PGDATA is already populated. Auth/PostgREST/Realtime/Storage authenticate with `POSTGRES_PASSWORD` from `.env`, so a NULL password produces exactly `password authentication failed for user "supabase_auth_admin"` / `"authenticator"` and a restart loop.

10. **Why `_supabase` is missing** — same root cause. `CREATE DATABASE _supabase` exists only in `migrations/97-_supabase.sql`, which runs in the same skipped one-shot init phase. `logs.sql` and `pooler.sql` also target `_supabase`, so analytics/supavisor would fail even after fixing the passwords alone.

## Note for the app deployment step (later)

This project's `supabase/migrations/*.sql` and `supabase/functions/sharvi-ai` are applied only after the runtime is healthy — migrations via `psql` against the self-hosted `postgres` DB, the function by placing it under `docker/volumes/functions/`. Out of scope for this debugging pass.
