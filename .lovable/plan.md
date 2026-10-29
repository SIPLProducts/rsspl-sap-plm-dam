# Work Order Control tab — SAP layout

Rebuild the Control tab to match the SAP "Control" screen, using the same SAP-style row layout already used on Additional Data and Location.

## Layout

```text
+-- Administrative data ----------+-- Planning indicator --------+
| Entered By   [______]           | ( ) Planned order            |
| Created On   [dd.mm.yyyy]       | ( ) Immediate order          |
| Changed By   [______]           | ( ) Unplanned order          |
| Changed On   [dd.mm.yyyy]       |                              |
+---------------------------------+------------------------------+
+-- Parameters ---------------------------------------------------+
| Costing Sheet  [____]          Status Profile [______]          |
| Overhead key   [____]          PriorityType   [__]              |
| Plnd Costing Va[____]          Category       [_]               |
| Act. Costing Va[____]          MaintProfile   [____]            |
| RA Key         [____]          ExternProfile  [________]        |
| Op./act. incrmt[____]          Mat.Profile    [________]        |
+-----------------------------------------------------------------+
+-- Reservations/purchase requisitions ---------------------------+
| Res./Purc. req. [ dropdown: Never / From release / Immediately ]|
+-----------------------------------------------------------------+
```

## Field mapping (SAP field names)
- Administrative: ERNAM, ERDAT, AENAM, AEDAT
- Planning indicator (radio): PLKNZ / IPHAS-style alias (values 1 Planned, 2 Immediate, 3 Unplanned)
- Parameters: KALSM, ZSCHL, KLVARP, KLVARI, ABGSL, AUFKT/ANZPL increment (OP_INCR), STSMA, ARTPR, AUTYP/ATYP category, RSPL profile (MAINT_PROFILE), external profile (EXT_PROFILE), material profile (MAT_PROFILE)
- Reservations: RSORD (dropdown with SAP's standard 1/2/3 codes)

## Behavior
- All fields editable; Planning indicator is a radio group, Reservations a dropdown.
- Fields present in the active API configuration keep their existing bindings and are sent to SAP exactly as today; fields not in the configuration are local-only drafts and are never sent.
- Values in Edit/Display come from the live SAP row; Display stays read-only.
- No change to Save, validation, lookups, payloads, or other tabs.

## Technical details
- Replace the `sap-admin` section in `workOrderPresentation.ts` with three `sap-rows` sections (Administrative data + Planning indicator side-by-side, Parameters 2-column, Reservations).
- Add `radio` and `select` slot kinds to the existing `sap-rows` renderer in `CreateWorkOrder.tsx` (options from slot metadata, not hardcoded values in rendering).
- Extend the control-tab key classifier with the new aliases so they don't appear in other tabs.
- Add `src/test/workOrderControlLayout.test.ts` checking section order and field labels.
