# Remove static data from the Notifications screens

Goal: nothing on the Notifications list or Create/Change Notification form comes from hardcoded sample values. Everything is either typed by the user or returned by the live SAP API.

## 1. Create / Change Notification form

- **Notification Type (QMART)**: replace the dropdown (M1 / M2 / M3) with a manual text input, same styling as the other fields, mapped to the same `qmart` key.
- **Planner Group (INGRP)**: replace the dropdown (920 / PG1 / PG2 / PG3) with a manual text input mapped to `ingrp`.
- **Priority (PRIOK)**: unchanged — 1–4 is a fixed SAP domain, not data.
- **Plant defaults**: remove the silent `1710` fallback currently applied to Planning Plant (IWERK) and Maintenance Plant (SWERK); those fields start empty and only send what the user typed.
- **Placeholder hints**: replace value-like example placeholders (`e.g. 217100054`, `e.g. 1710-SPA-SAC-PLAR3-CLR2`, `e.g. 1710`, `e.g. 10000191`, `e.g. Sandeep`, `e.g. YB-PMME1`, `e.g. ME02`) with neutral hints such as "Enter equipment number" so no sample SAP values are shown.
- Notification Date/Time still default to the current browser clock; item row 1 still starts blank.

## 2. Notifications list screen

- Status and Priority filter options stay as the fixed SAP domain lists (Outstanding / Order Assigned / In Process / Completed and 1–4).
- Type, Plant, Equipment and Functional Location filters already derive from fetched rows — confirm they render only when rows exist and no leftover placeholder entries remain.
- Remove any remaining mock/localStorage notification fallbacks still referenced from this screen so the list is purely live SAP data (loading, empty and error/retry states already exist).

## Notes

- No change to the SAP payload contract, API Settings entries, or any other module.
