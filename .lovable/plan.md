# Restore Object Part Code, remove Object Part Code Text (Items tab)

## Goal
In the Notification screen's Items tab, bring back the Object Part Code (OTEIL) column and remove the Object Part Code Text column, keeping the rest of the table and all behavior unchanged.

## Current state (confirmed)
`src/pages/CreateNotification.tsx` Items table columns today: Item (QLFDPOS), Object Part Grp (OTGRP), Item Text (FETXT), Object Part Code Text, Damage Grp (FEGRP), Damage Code (FECOD), Damage Code Text, remove button. OTEIL is still stored in item state and sent in the SAP payload — only its visible column was removed earlier.

## Changes (presentation only)
1. In the Items table header, add **Object Part Code (OTEIL)** back after Object Part Grp, and remove the **Object Part Code Text** header.
2. In each row, render the existing Object Part code selector (`renderItemSelector('OBJECT_PART', item, idx, 'code')`) in the restored column, and delete the Object Part code text input cell.
3. Keep column order: Item, Object Part Grp, Object Part Code, Item Text, Damage Grp, Damage Code, Damage Code Text, remove.
4. Update the empty-state `colSpan` to match the new column count.

## What stays untouched
- Item state, F4 lookups, `updateItem`, payload construction (OTEIL was never removed from the request), sort numbering, Add/Remove item, Create/Edit/Save flows, and all other tabs.
- The Object Part Code Text value remains in state/payload as configured; only its visible input is removed (same treatment OTEIL had before).

## Verification
- Run the full test suite (`bunx vitest run`).
- Check the preview at `/notifications/create`: Items tab shows Object Part Code with its F4 picker beside Object Part Grp, no Object Part Code Text column, and Add/Remove/selection still work in both Create and Edit.
