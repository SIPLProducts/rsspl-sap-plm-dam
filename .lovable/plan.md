# Self-hosted backend initialization diagnosis

## Scope

Provide an analysis-only response. No repository, server, container, database, or configuration changes will be made.

## Diagnosis approach

1. Map the reported state to the official database image’s initialization order:
   - built-in `init-scripts/*.sql`
   - compose-mounted `98-webhooks.sql`, `99-jwt.sql`, and `99-roles.sql`
   - `migrations/*.sql`, including `97-_supabase.sql`
2. Explain why roles can exist with null passwords while `_supabase` is absent.
3. Separate the confirmed failure boundary from the still-unconfirmed triggering SQL error; the exact trigger requires the first `ERROR` in the initial `supabase-db` logs.
4. State whether any documented setup command was omitted and distinguish a known failure symptom from a confirmed current upstream defect.
5. Provide the correct recovery decision:
   - fresh, disposable initialization: correct the triggering error and reinitialize the database directory;
   - installation containing data: preserve the data and recover deliberately rather than deleting the database directory.

## Evidence to cite

- Official `docker/docker-compose.yml` database mounts and service connection strings.
- Official `docker/volumes/db/roles.sql` password assignments.
- Official `docker/volumes/db/_supabase.sql` database creation.
- Official Postgres image `migrations/db/migrate.sh` execution order and `ON_ERROR_STOP=1` behavior.
- Matching official issue history, clearly identified as historical evidence rather than proof of the current trigger.

## Deliverable

A direct answer to the five questions, including read-only commands to identify the first failed initialization statement and safe recovery guidance. Secrets will not be printed.
