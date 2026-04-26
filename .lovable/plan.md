Plan to fix API Settings save/publish removing APIs

What will change

1. Keep the saved API visible after clicking Save/Publish
- Update the save flow so it always replaces the current API using the final saved ID returned by the backend.
- If a new API starts with a temporary browser ID and the backend assigns a UUID, the list will replace the temporary item instead of adding/removing the wrong item.
- After saving, keep the user on the same API edit screen instead of returning to the list and appearing like APIs refreshed/disappeared.

2. Make local app cache and cloud data consistent
- Centralize the cache update inside the shared SAP config helper.
- Avoid double-writing localStorage from both the helper and the API Settings page, which can overwrite a correct saved list with stale data.
- Re-fetch the latest API list after a successful save so the application shows the same APIs that were actually saved.

3. Protect against incomplete/invalid API data disappearing
- Normalize fields before saving:
  - `fields` always saved as an array
  - required string fields default to empty strings
  - method defaults to `GET`
  - status defaults to `Active` or the selected value
- Add clearer error handling so if a save fails, the API remains on screen and the user sees the real error instead of the list silently changing.

4. Improve action buttons to avoid accidental page/form submit behavior
- Set all SAP API Settings action buttons to `type="button"` where needed:
  - Save/Publish
  - Test
  - Add Field
  - Delete Field
  - Copy
  - Send Request
- This prevents browser submit/refresh behavior from interfering with the React state.

Technical details

Files to update:
- `src/pages/SapIntegration.tsx`
  - Update `saveConfig` to use a stable previous ID and the backend-saved ID.
  - Re-sync list from backend after save.
  - Keep edit screen open after save.
  - Add button `type="button"` safeguards.
- `src/lib/sapConfig.ts`
  - Make `upsertSapConfig` update localStorage by matching either old temporary ID or saved backend ID.
  - Optionally accept previous ID for stable cache replacement.
  - Add safer row/config normalization.

No database schema changes are needed.