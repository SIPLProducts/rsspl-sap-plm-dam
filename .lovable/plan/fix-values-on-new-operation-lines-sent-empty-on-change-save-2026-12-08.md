# Fix: values on new Operation lines sent empty on Change Save

## What happens
In your sample, the 3rd line (0030) shows Work Center 3750EL, Plant 3750, Control Key PM01 on screen, but SAP receives ARBPL, WERKS, STEUS, DAUNO, CALC_KEY etc. as blank. Only Operation No., Description, Activity Type, Work, Number and Unit are carried over.

## Why
When building the Change request, each operation line is filled from:
1. the line SAP originally sent (lines 1 and 2 have one, line 3 does not), then
2. six fixed screen fields only.

Work Center, Plant, Control Key, Duration and Calculation Key for a line are kept in the screen's per-line SAP values, which the Save step only reads for the first line. So a newly added line loses them.

## Fix
- On Change Save, for every operation line, also apply that line's own screen values (matched by Operation No., falling back to its position) on top of the SAP line and before the six fixed fields.
- The same per-line reading is used for every line, not just the first.
- Line actions stay as now: CREATE for new, CHANGE when edited, DELETE when removed, blank when untouched.
- No new fields, no changed field names, same request shape; Create mode unchanged.

## Check
- Test: order with lines 0010, 0020 from SAP plus new 0030 with Work Center 3750EL, Plant 3750, Control Key PM01, Work 0.3 -> 0030 is sent with those values and OP_ACT CREATE; 0010/0020 unchanged stay blank.
- Run existing Work Order Change tests.

## Technical details
`buildItemizedChangePayload` in `src/lib/sapWorkOrderChange.ts`: replace the `index === 0` `Edits.operations` overlay with a per-row overlay from `ConfiguredPayload.OPERATIONS` (matched by ACTIVITY/VORNR, else index), skipping action keys, applied after live values and before `OPERATION_FIELDS`. `markItemAction` keeps comparing against the original SAP record.
