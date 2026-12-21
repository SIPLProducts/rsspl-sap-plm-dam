# Combine Notification Object Parts and Damage Parts

## Scope
Combine the two pictured Items sub-tabs, **Object Parts** and **Damage Parts**, into one **Object & Damage Parts** tab in Notification Create, Change, and Display. Leave General Information, Malfunction Data, Causes, Tasks, Activities, and Dates unchanged.

The current screen renders both views from the same item rows, with separate controls for Object Part and Damage selections. Keep those shared rows and existing bindings rather than copying or merging data.

## Layout
- Show one aligned item table with columns in this order: Item, Object Part Grp, Object Part Code, Damage Grp, Damage Code, Item Text, and the existing remove action.
- Keep a single Add Item button and one remove action per item; both continue operating on the existing shared item row.
- Retain wide Object Part controls so full selected codes and descriptions remain readable. Give Damage controls consistent heights and adequate widths, with Item Text remaining easy to enter.
- Keep horizontal scrolling within the table on narrower screens rather than squeezing or clipping fields.
- Update the heading and empty-row column span to match the combined table.
- Keep Damage Code Text and Object Part Description absent from the UI, as previously requested; retain their internal values and mappings.

## Preserve behavior
- Reuse the current Object Part and Damage selectors, including group-dependent codes, SAP-returned descriptions, existing-value fallbacks, loading/error feedback, and separate Retry actions.
- Preserve manual Item Text, including explicit clears; selecting groups or codes must not overwrite it.
- Preserve item ordering, read-only displayed serials, original SAP identifiers, additions/removals, and all configured row metadata.
- Keep Display and completed-record restrictions unchanged.
- Make no changes to validations, Save handlers, SAP requests, endpoints, configuration records, database data, or business logic.

## Technical changes
- In `NotificationWorkspace`, replace the two item tab triggers and panels with one combined panel; remove the now-unnecessary Object/Damage view-switch callback.
- In `CreateNotification`, remove presentation-only `itemsSubTab` state and conditional column rendering. Render both sets of existing controls against each original item row and show each lookup's existing error/Retry feedback.
- Update the existing tab-dependent tests to use the combined tab while retaining their behavior assertions.

## Verification
- Check Notification Create, Change, and Display using controlled SAP responses: all combined fields appear together, the other tabs remain available, and Display stays read-only.
- Exercise both independent group/code selections, manual Item Text preservation, adding/removing items, and existing SAP values in Change/Display.
- Check desktop and narrow-screen alignment and table scrolling.
- Run the relevant Notification workspace, item-text, mode, Object Part F4, item-order, and payload regression tests; inspect the latest build checks.
- Use intercepted requests for browser checks without writing to live SAP. Report live SAP verification separately as untested.
