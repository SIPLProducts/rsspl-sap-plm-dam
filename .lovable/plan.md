# Maintenance Activity F4 (Work Order Create / Change)

## What you'll see
- The Maintenance Activity box on Create and Change Work Order becomes a searchable dropdown.
- Options come live from SAP (the "F4S IN WORK ORDER" API, `/dam/f4_help_funct/f4`), shown as "001 – Corrective Maintenance".
- Typing filters by code or text. Picking one fills the box with the code (e.g. `001`).
- While loading, a small "Loading…" note shows; if SAP fails or returns nothing, an error note appears and the box still accepts typed input, so nothing gets blocked.
- On Change, the order's current SAP value stays selected even if it's not in the list.

## What stays the same
- The request still sends `ILART` exactly as today, with the chosen code. No other fields, checks, layouts or APIs change.
- No built-in or hardcoded list; if the F4 API is missing or inactive, the field stays a plain text box like now.

## Technical details
- New `src/lib/sapWorkOrderF4.ts`: finds the active GET config whose address contains `/f4_help_funct/f4` (not by name), calls it through the existing `resolveConfig`/proxy transport, reads the `ilart` array (case-insensitive, `value`/`label`), de-duplicates, keeps SAP order. Cached per session; stale-result guard.
- New isolated `MaintenanceActivityF4` combobox (shadcn Command + Popover) in `src/components/work-orders/`, used only for the `ILART`/`ilart` binding in `CreateWorkOrder.tsx`; it calls the existing `update` function, so payload builders are untouched.
- Tests: parsing of the sample reply, config identification by address, selected code reaching `ILART` in Create and Change payloads.
- Record the identification rule in `src/lib/AGENTS.md`.
