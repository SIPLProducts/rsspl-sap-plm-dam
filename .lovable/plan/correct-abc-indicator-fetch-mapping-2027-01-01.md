# Correct ABC Indicator Fetch mapping

## Confirmed issue
The supplied SAP response contains `ABCINDIC: "A"`, while Display Work Order shows an empty ABC Indicator field. The Fetch normalization retains the original SAP row, but the Location value resolver checks `ABCIND` and `ABCKZ`, not `ABCINDIC`. Change uses that same resolver for its untouched Location value.

## Changes
1. Correct the ABC Indicator response resolver to read case-insensitively in this order: `ABCINDIC`, `ABCIND`, then `ABCKZ`. Preserve an explicit blank or null from the preferred key instead of replacing it with a stale legacy value or template sample.
2. Bind that fetched value to the existing Location ABC Indicator field in Change and Display. Change keeps its dropdown and user-selected values or explicit clears; Display stays read-only. Ensure a returned ABCINDIC field is consumed by the existing Location slot rather than appearing as a duplicate additional field.
3. Keep ABC Indicator save readback verification aligned with the same response alias priority, so a correct ABCINDIC reply confirms the selected value and a mismatch remains unconfirmed. Do not replay Save or change its payload structure.

## Preserved behavior
- Create Work Order, dropdown choices and existing ABCINDIC request mappings remain unchanged.
- Preserve Sort Field, all other response mappings, field positions, validations, endpoints, settings and middleware.
- Use SAP values only; never hardcode the screenshot value or use template defaults as fetched data.
- Retain compatibility with older responses that supply ABCIND or ABCKZ.

## Verification
- Add tests for ABCINDIC-only responses in Change and Display, lowercase keys, numeric/string codes, preferred-key precedence, blank/null values, absent values and legacy fallbacks.
- Verify Change selections and explicit clears survive tab changes, and Display remains read-only with no duplicate ABC Indicator field.
- Test matching and mismatching ABCINDIC save readbacks and unchanged Create/Change payload shapes.
- Reproduce the reported blank field in the running preview with an intercepted ABCINDIC-only SAP response before the fix, then confirm the value appears after it in both screens. Check light and Glass themes at desktop and narrow widths.
- Exercise controlled Save requests to verify selected and cleared codes still reach ABCINDIC without live SAP writes; run focused tests and compilation checks.

## Technical scope
Adjust only the shared ABC Indicator Fetch aliases, their Location slot consumption where necessary, corresponding Location readback comparison and focused tests. The original SAP row already survives normalization, so no broad response-parser rewrite or API configuration change is required.
