# Equipment Create/Change screen — full SAP field set

Bring the Equipment screen in line with the reference field list, in the same order, without touching the SAP request payloads or any existing logic.

## Field order (as in reference)

1. Equipment Number (exists)
2. Description (exists — move up to position 2)
3. Equipment Category (exists)
4. Object Type (exists)
5. Start-up Date — new
6. Acquisition Value — new
7. Acquisition Date — new
8. Manufacturer (exists)
9. Model Number — new
10. Manufact. Serial Number — new
11. Construction Year (existing Manufacturing Year / BAUJJ, relabeled)
12. Maintenance Plant (exists)
13. Location (existing Storage Location / STORT, relabeled "Location")
14. ABC Indicator — new
15. Sort Field — new
16. Company Code (exists)
17. Business Area — new
18. Cost Center (exists)
19. Asset — new
20. Planning Plant (exists)
21. Planner Group — new
22. Main Work Center (existing Work Centre / LGWID, relabeled)
23. Catalog Profile — new
24. Functional Location (exists)
25. Superior Equipment — new
26. Position — new
27. Technical Ident. Number — new
28. Superior FunctLocation — new

Existing extras kept at the end of the form so nothing is lost: Status, Manufacturing Month, Manufacturing Date, Warranty Start / End, Equipment File, Equipment Path.

## Technical notes

- All work is in `src/pages/CreateEquipment.tsx`: add keys to the `form` state, add matching `Input` blocks in the same 3-column grid style as the rest, and reorder the existing blocks.
- Description becomes a normal single-column `Input` in slot 2 (matching the Functional Location screen convention) instead of a full-width textarea.
- `mapEquipmentToForm` gets fallback key lookups for the new fields so edit mode fills them from live SAP data: `INBDT` (start-up), `ANSWT`/`ANSDT` (acquisition value/date), `TYPBZ` (model), `SERGE` (serial), `ABCKZ`, `EQFNR` (sort field), `GSBER` (business area), `ANLNR` (asset), `INGRP` (planner group), `RBNR` (catalog profile), `HEQUI` (superior equipment), `HEQNR` (position), `TIDNR` (technical ident), `TPLMA` (superior FL).
- Create (POST) and Change (PUT) payload builders are left exactly as they are — no new keys sent to SAP in this step. New fields are display/capture only until you confirm the SAP key list for the write calls.
