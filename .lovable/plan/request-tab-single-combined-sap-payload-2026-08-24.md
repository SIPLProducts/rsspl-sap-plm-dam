# Request tab: single combined SAP payload

Extend the endpoint editor's **Request** tab so the mapped fields produce one combined JSON payload sent in a single API request, matching the second reference image (Body template (JSON) editor + "Save request" action). No hardcoded SAP values; existing endpoints and screens keep working.

## Request tab layout (after the mapping table)

```text
Map UI fields to SAP request parameters.              [ + Add Field ]
┌ UI Field Name │ SAP Parameter │ Data Type │ Required ┐
└ … existing rows …                                    ┘

Payload root key (optional)   [ report                     ]
Body template (JSON)          [ Generate from fields ] [ Format ]
┌──────────────────────────────────────────────────────────┐
│ {                                                        │
│   "report": {                                            │
│     "plant_from": "",                                    │
│     "plant_to": ""                                       │
│   }                                                      │
│ }                                                        │
└──────────────────────────────────────────────────────────┘
                                          [ Save request ]
```

- **Payload root key**: free text (blank = flat object). Wraps all mapped parameters in one object, e.g. `report`, `CHANGE`, `IS_INPUT`.
- **Generate from fields**: builds the template from the mapping rows — every `SAP Parameter` becomes a key with an empty default derived from its Data Type (`""`, `0`, `false`), all inside the root key. Nothing is hardcoded; the template comes entirely from what the user mapped.
- Manual edits to the template are preserved; regenerating merges new mapped keys in without dropping existing values.
- Inline validation shows a JSON error message under the editor and blocks saving invalid JSON.
- **Save request** persists the template and root key with the endpoint (same save path as the header Save button).

## Single-request behaviour

- One combined payload per call: all required SAP fields live in the one template object, so Test API and app-side callers send a single request — no per-field or chained calls.
- **Test API** tab prefills its Request Body from the saved template (falling back to today's sample payloads only when an endpoint has no template), so testing sends exactly the combined payload.
- Callers keep using `callSapViaProxy`; a new helper `buildRequestBody(config, values)` merges caller-supplied values into the stored template by SAP parameter name and is used where a body is assembled. Existing call sites that already pass explicit bodies are untouched.

## Technical notes

- Migration: add `body_template text` and `body_root_key text` columns to `public.sap_api_configs` (nullable, default empty), mapped in `rowToConfig` / `configToRow` in `src/lib/sapConfig.ts` as `bodyTemplate` / `bodyRootKey`.
- `SapApiConfig` gains optional `bodyTemplate`, `bodyRootKey`; `ApiConfig` in `src/pages/SapIntegration.tsx` mirrors them, with `''` defaults so existing rows and cached configs stay valid.
- Template generation and merge helpers live in `src/lib/sapConfig.ts` so any screen can reuse them.
- Existing `parseRequestJson` is reused for validation; shadcn components and semantic tokens only.

## Out of scope

- Response, Credentials, Settings, Test API layout changes beyond the body prefill.
- Changing existing endpoint definitions or the sample payload constants.
