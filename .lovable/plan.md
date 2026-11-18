# Separate Requisition Letter and Gate Pass in the menu

Split the current "Requisition Letter-Gate Pass" menu section into two sections:

```text
REQUISITION LETTER-GATE PASS
  Requisition Letter-RGP
  Requisition Letter-NRGP

GATE PASS
  Returnable Gate Pass
  Non-Returnable Gate Pass
```

- Each section opens and closes on its own, like the other menu sections.
- Screens, links, roles and SAP behaviour stay exactly the same; only the menu grouping changes.

## Technical details
- `src/components/layout/AppSidebar.tsx`: move the two `/gate-pass/returnable` and `/gate-pass/non-returnable` items into a new group `{ label: 'Gate Pass', items: [...] }` placed right after the Requisition Letter group.
