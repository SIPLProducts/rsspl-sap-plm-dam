# Fix spacing gaps on the Work Order screen

## Cause
The large empty area between the tab bar and the Operations table (see screenshot) comes from the hidden tab panels. The Work Order style sheet forces every panel with the tab-content style to `display: grid`, which overrides the browser's "hidden" state. All eight inactive panels (HeaderData, Costs, Partner, Objects, Additional Data, Location, Planning, Control) still render as empty boxes with 1rem padding each, stacking into a gap above whichever tab is active.

## Changes (styling only, `src/styles/work-order-workspace.css`)
1. Hide inactive tab panels: `.work-order-screen [role='tabpanel'][hidden], [data-state='inactive'] { display: none !important; }` — removes the gap on every tab.
2. Tighten spacing consistency:
   - Join the heading, central header, tab bar and active panel into one continuous card (matching borders, no double borders, rounded bottom on the panel).
   - Reduce central header bottom padding so the Description box doesn't leave extra white space before the tabs.
   - Use one panel padding (0.75rem) and one section gap (0.75rem) across all tabs.
   - Align the Operations/Components section header (title + Add button) vertically, same height as other section titles.

## Not changed
No fields added/removed, no labels renamed, no changes to saving, lookups, SAP actions or data handling. Only the CSS file is edited.

## Verification
Open Create Work Order in the browser, click through each tab, and screenshot to confirm the Operations table sits directly under the tab bar and other tabs have no leftover gaps.
