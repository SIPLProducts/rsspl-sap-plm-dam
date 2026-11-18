# Search APIs by name in SAP API Settings

The search box already looks at API names, but it reads as endpoint-only and only finds an exact continuous phrase (for example "work change" does not find "Change Work Order").

## What changes
- Placeholder becomes "Search by API name or endpoint…".
- Search matches API name, endpoint address, description, HTTP method and SAP system.
- Every word typed must appear somewhere, in any order and any letter case ("work change" finds "Change Work Order").
- Extra spaces are ignored; clearing the box shows all APIs again.
- Empty result message stays as it is.

## Not changed
Add/Edit/Test/Delete, enable switches, active SAP system filter, saved settings and every SAP call.

## Technical details
- `src/pages/SapIntegration.tsx`: replace the `filteredConfigs` predicate with a token-based match over `name`, `endpointPath`, `description`, `method`, `system`; update the placeholder.
- Extract the predicate as `matchesApiSearch(config, query)` in `src/lib/apiSearch.ts` with a small test in `src/test/apiSearch.test.ts` (name-only match, word order, case, empty query).
