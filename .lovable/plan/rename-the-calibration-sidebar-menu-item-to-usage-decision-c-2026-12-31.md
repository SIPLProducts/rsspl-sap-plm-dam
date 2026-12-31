# Rename the Calibration sidebar menu item to "Usage Decision Create"

## What changes

In the sidebar's Calibration group, the menu entry currently labelled **Usage Decision** will be labelled **Usage Decision Create**.

Before:

```text
Calibration
  Results Recording
  Result Recording Display
  Usage Decision              <- becomes "Usage Decision Create"
  Usage Decision Display
  Calibration Certificate
```

After:

```text
Calibration
  Results Recording
  Result Recording Display
  Usage Decision Create
  Usage Decision Display
  Calibration Certificate
```

## What stays exactly the same

- The screen still opens at the same address (`/calibration/usage-decision`).
- The icon, position in the list, and highlight-when-active behavior are unchanged.
- No page content, form, button, validation, or SAP API call is touched.
- **Usage Decision Display** and every other menu item keep their current names.
- Permissions and role-based visibility are unaffected.

## Technical details

- Single edit in `src/components/layout/AppSidebar.tsx`, the `calibrationChildren` list: change the entry's `title` from `'Usage Decision'` to `'Usage Decision Create'`. Its `url`, `icon`, and `match` function stay as they are.
- The label is defined only in that one place; no other file reads it. Existing tests reference "Usage Decision Display" and in-page headings, not this menu label, so none need updating.
- Verification: run the sidebar and calibration test files, then confirm in the preview that the renamed entry still opens the Usage Decision screen and that the entry highlights while on it.

## Not included

- No rename of the screen's own heading, the API configuration name, or the "Usage Decision Display" menu item.
- No deployment to QAS.
