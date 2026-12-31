# Rename the Calibration sidebar item to "Usage Decision Create"

## What changes

The Calibration group in the sidebar currently lists:

```text
Results Recording
Result Recording Display
Usage Decision            <- becomes "Usage Decision Create"
Usage Decision Display
Calibration Certificate
```

Only the visible label of that one item changes. Its address, icon, highlight behavior,
the page it opens, and every other menu item stay exactly as they are.

## How

- Edit the single Calibration entry in `src/components/layout/AppSidebar.tsx`
  (`calibrationChildren`): `title: 'Usage Decision'` → `title: 'Usage Decision Create'`.
- Keep `url: '/calibration/usage-decision'`, the `ClipboardList` icon, and the existing
  `match` function untouched, so the item still highlights on that page only.
- Leave `Usage Decision Display` and all other groups (Notifications, Work Orders,
  Confirmations, etc.) unchanged.
- No change to routes in `src/App.tsx`, the Usage Decision page, its form, or any SAP
  request/response handling.

## Verification

- Run the existing sidebar test (`src/test/AppSidebarOrder.test.ts`) plus the focused
  Calibration tests to confirm nothing else moved.
- Browser check on the running preview: the sidebar shows "Usage Decision Create",
  clicking it still opens the Usage Decision screen, the item stays highlighted there,
  and "Usage Decision Display" still opens its own screen.
- Confirm the production build is clean.

## Out of scope

- No page heading, button, or API wording changes.
- No deployment to the QAS server.
