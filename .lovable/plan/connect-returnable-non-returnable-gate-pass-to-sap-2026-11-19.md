# Connect Returnable / Non-Returnable Gate Pass to SAP

All calls use the same SAP address as the Report: POST `/dam_form_apis/rgp/gatepass?sap-client=300`, with the logged-in SAP user sent as `USERID`. Each screen works the same way for RGP and NRGP; the reply's `gpType` must match the screen's type, otherwise nothing is shown or saved.

## What each screen does

| Screen | Action sent | What the user sees |
|---|---|---|
| Create | `FETCH_RL` with RL number -> shows the letter; button `GENERATE_GP` | Letter header + materials load from SAP; "Generate Gate Pass" shows SAP's message and the new GP number, with approval levels |
| Display | `FETCH_GP` with GP number | Header, materials, approval levels, Print |
| Change | `FETCH_GP`, then `UPDATE_GP_REMARKS` with `ITEMS[{ITEM_NO, REMARKS}]` | Only item Remarks are editable (the API changes only remarks); Save then reloads from the reply |
| Store Incharge / Plant SCM Head / Plant Head | GP number lookup (`FETCH_GP`), then `APPROVE_GP`, `REJECT_GP`, `REVOKE_GP` | Approve / Reject / Revoke buttons with a confirm dialog; status and level refresh from SAP's reply |

Success is shown only when SAP replies `success: "true"`; otherwise SAP's `message` is shown. Nothing is retried automatically.

## F4 dropdowns (searchable, same style as the Report Plant dropdown)
- Report: Plant (already), Department, Gate Pass Status (PENDING / APPROVED / REJECTED), Gate Pass Type stays fixed to the screen.
- Create form: Plant and Department dropdowns, Unit of Measure (EA, NOS, KG, M, L, SET...).
- Gate Pass No. lookups (Display / Change / approvals): dropdown filled from the existing Report API for this type, so users can pick a GP number instead of typing it.

## API Settings
New entries per type ("Gate Pass RGP Fetch RL", "... Generate", "... Display", "... Change Remarks", "... Approve", "... Reject", "... Revoke") are added only if missing, prefilled with the document's payloads, Active. Existing entries (including Report) are not changed.

## Technical details
- New `src/lib/sapGatePass.ts`: payload builders per ACTION, response parser (header/items/approvals, tolerant of `rlNo`/`rlno`/`rINo`, `gpLevel`/`gplevel`, `gpType`/`gptype` casing), type guard, transport through existing `sapConfig` (CSRF pre-fetch, proxy).
- `gatePass.ts`: extend config list and `findGatePassConfig` by exact name; `submitGatePassAction` replaced by real calls.
- `GatePassScreen.tsx` / `GatePassForm`: wire screens, approvals table from `approvals[]`; reuse `PlantF4Input` and add a generic `OptionF4Input`.
- Tests: payload shape per ACTION, success only on `success:"true"`, type mismatch rejected, casing aliases parsed.
- Update AGENTS.md rule for Gate Pass writes (no longer blocked).

## Question
Which SAP user goes in `USERID`? Default: the user name of the active SAP system in API Settings.
