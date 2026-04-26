The edit screen is showing “No active Change Functional Location API configured” because API Settings uses flexible matching (`change/update + functional location/floc`), but the edit page currently only checks a few exact keywords via `findActiveConfig`. If your saved API name is slightly different, plural, or abbreviated, API Settings can test it while the edit page cannot find it.

I’ll fix the edit screen to use the same matching behavior as API Settings.

Changes to implement:

1. Add shared flexible config lookup for Change Functional Location
- In `CreateFunctionalLocation.tsx`, search all active POST configs.
- Match names/endpoints like:
  - `Change Functional Location`
  - `Change Functional Locations`
  - `Update Functional Location`
  - `Functional Location Change`
  - `Functional Location Update`
  - `FLOC Change`
- Prefer configs with credentials/proxy secret, same as the current config lookup behavior.

2. Avoid accidentally picking Create Functional Location in edit mode
- Edit mode will only use change/update matching first.
- It will not fall back to the generic `functional location` POST match unless it is clearly a change/update config.

3. Keep payload exactly as API Settings
- Save from the edit screen will continue to send:
```json
{
  "CHANGE": {
    "FUNCLOC": "...",
    "EQART": "...",
    "START_FROM": "YYYY-MM-DD",
    "IWERK": "...",
    "KTX01": "...",
    "SWERK": "...",
    "STORT": "...",
    "BEBER": "...",
    "LGWID": "...",
    "KOSTL": "...",
    "BUKRS": "...",
    "TPLKZ": "...",
    "FLTYP": "...",
    "TPLMA": "..."
  }
}
```

4. Improve the error message
- If no matching config is found, the toast will explain that the API Settings config name should include “Change” or “Update” and “Functional Location”, or `FLOC`.

Validation:
- Run TypeScript check after the fix.