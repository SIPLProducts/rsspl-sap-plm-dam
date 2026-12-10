# Show WORK_ACTUAL in Actual Work (Operations tab)

## What you will see
On Work Order Display (and Change), the read-only **Actual Work** cell in each Operations row shows the SAP `WORK_ACTUAL` value from the order's reply.

## Change
- In the Operations column layout, the Actual Work column currently reads only `ISMNW` / `ACT_WORK`. Add `WORK_ACTUAL` as the first alias: `['WORK_ACTUAL', 'ISMNW', 'ACT_WORK']`. The existing first-nonblank lookup keeps the old keys as fallback.
- Cell stays read-only; nothing sent to SAP changes, no other mapping touched.

## Check
- Add a small test that a live operation row with `WORK_ACTUAL: "2.5"` shows `2.5` in Actual Work, and that `ISMNW` still works when `WORK_ACTUAL` is absent.
