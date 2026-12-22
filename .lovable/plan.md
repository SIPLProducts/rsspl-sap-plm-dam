# Notification Create: Effect, Revision, and Long Text

## Diagnosis

The three screenshots symptoms have one shared configuration-driven explanation:

- **Effect missing:** the screen renders Effect only when the active **Create Notification** request template contains `EFFECT`.
- **Revision on the other side:** when `REVISION` is present, it renders in **Planning & Responsibilities**. When it is absent, the fallback Revision box appears under **Dates**, as in the QAS screenshot.
- **Long Text greyed out:** when `LONG_TEXT` is absent or cannot be parsed, the screen deliberately shows a blank read-only fallback instead of an editable field.

The bundled DEV release does contain `EFFECT`, `REVISION`, and `LONG_TEXT`. Therefore, inserting 21 APIs and reaching 128 total rows does not prove that Notification Create loaded the released definition. The total count includes unrelated APIs and does not validate the selected row's template, storage format, duplicates, or browser cache.

This is a screen-configuration issue, not evidence of an SAP server failure.

## Read-only QAS verification

Run this in QAS Studio before changing anything:

```sql
SELECT
  id,
  name,
  method,
  status,
  system,
  created_at,
  jsonb_typeof(body_template) AS template_storage,
  body_template::text LIKE '%"EFFECT"%' AS has_effect,
  body_template::text LIKE '%"REVISION"%' AS has_revision,
  body_template::text LIKE '%"LONG_TEXT"%' AS has_long_text
FROM public.sap_api_configs
WHERE upper(method) = 'POST'
  AND lower(btrim(name)) = 'create notification'
ORDER BY created_at;
```

Expected released values are `has_effect = true`, `has_revision = true`, and `has_long_text = true`. The application currently expects `template_storage = string`, containing JSON text. An `object` value or unparsable text can produce all three symptoms even when the fields are visibly present in Studio.

Also check for multiple Active rows: the current screen selects the first matching Active row by creation order, so an older duplicate can supply the layout.

## Correction plan

1. Use the query result to identify whether the problem is the saved template, its storage type, a duplicate selected row, or the browser's cached settings.
2. If the QAS row differs from the release, correct only the existing **Create Notification** definition using the released DEV template and mappings. Preserve QAS connection settings, credentials, SAP client, middleware, timeout, and Active/Inactive choice; do not insert more APIs or call SAP.
3. If the database row is already correct, clear only the browser's cached `sap_api_configs` entry and reload Notification Create. Confirm that the settings read succeeds, because a failed read falls back to the cached copy; a hard refresh alone does not remove that entry.
4. Verify Create Notification shows Effect below Equipment, Revision under Planning & Responsibilities, and an editable Long Text area. Enter test values without saving and confirm the existing form controls and F4 buttons still work.
5. For a permanent safeguard, make configuration loading accept both supported JSONB representations and report ambiguous duplicate Active Create Notification rows explicitly instead of silently using whichever row was created first. Add focused tests for all three fields and preserve the existing Create/Change SAP request contracts.

## Technical details

- Dynamic fields come from the active Create Notification `body_template`; mappings supply labels and input metadata.
- The fallback Revision and read-only Long Text are intentional presentation behavior when no mapped field is available.
- No database update, application code change, deployment, or SAP write is included in this investigation step.
