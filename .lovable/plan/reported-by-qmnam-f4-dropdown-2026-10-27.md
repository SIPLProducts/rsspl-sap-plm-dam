# Reported By (QMNAM) F4 dropdown

Turn the Reported By field on Create and Edit Notification into a searchable dropdown filled from the `reportedBy` list returned by the existing "F4s for Functional location" API card.

## What the user sees
- Options shown as "21000001 - Alla Ayodhya Rami Reddy" (plus department when SAP returns one); a search box filters by code, name or department.
- Selecting a value saves only the code (User Name) into Reported By, sent to SAP as QMNAM exactly as today.
- In Edit, a saved reporter not in SAP's list still shows and is kept.
- If the list can't load: a message appears under the field and the current free-text box stays usable.
- Display stays read-only; no calls there.

## Technical details
- Reuse `fetchFunctionalLocationF4Options('reportedBy')` (already reads `code`/`text`); extend normalization to also keep an optional `department` value, without changing other callers.
- `CreateNotification.tsx`: add `reporterOptions`/loading/error state loaded on mount (like Effect); replace the `reportedBy` field node with a searchable popover (Command) when options exist, falling back to the existing Input otherwise. Bound to the existing `reportedBy` state, so payload building, dirty checks and hydration are unchanged.
- Add a test for parsing `reportedBy` (code, trimmed text, department) and saved-value preservation.
