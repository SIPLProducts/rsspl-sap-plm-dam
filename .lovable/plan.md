# Fix Create Functional Location field generation

## Goal
Make **Generate from Fields** on Create Functional Location generate every field from the endpoint’s actual payload, while preserving the current API Settings design and all other SAP flows.

## Confirmed issue
- The saved Create Functional Location configuration currently contains **14 mapped fields**.
- Its active request template contains **27 payload fields**.
- The edit screen only restores the standard Functional Location mappings when the saved list is completely empty, so a partially saved list remains incomplete.
- The shared generator then receives only those incomplete mappings, which prevents all payload fields from being represented correctly.

## Implementation
1. Add a Functional Location mapping reconciliation helper that reads the actual flat JSON payload and ensures every payload key has one matching field row in payload order.
2. Preserve existing field labels, data types, required settings, IDs, and payload values; create mappings only for keys that are missing.
3. Apply reconciliation when Create Functional Location is opened and when **Generate from Fields** is clicked, so old incomplete configurations and newly pasted payloads both work.
4. Keep the generated body flat because the Create Functional Location API has no wrapper key, and retain the exact key casing from the actual payload.
5. Update only the existing Create Functional Location configuration’s field metadata so its 27 saved mappings match its current 27-key payload. Leave Display, Change, Work Center, and all other API configurations untouched.

## Validation
- Add focused tests for a 27-key Functional Location payload, partial existing mappings, preserved values/settings, key order, and no duplicate fields.
- Verify the Request tab displays all generated mappings and the body template contains every actual payload key.
- Verify saving and reopening retains all mappings, and confirm Create Work Center behavior is unchanged.

## Technical scope
- Primary UI logic: API Settings request editor.
- Shared payload utilities will only be extended with backward-compatible behavior needed for flat Functional Location payloads.
- No changes to Functional Location create submission, SAP endpoint, response handling, layout, or unrelated features.
