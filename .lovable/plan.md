# Additional Data → Organization: description boxes

## Finding
All the keys you highlighted are already read by the app:
- Company Code text ← BUKRS_DESC
- Controlling Area text ← KOKRS_DESC
- Responsible CCtr text ← RESPCCTR_DESC
- Profit Center text ← PRCTR_DESC
- Object Class text ← OBJCLS_DESC
- Process Group ← PROCESS_GROUP
- Main Plant text ← MAIN_PLT_DESC

In the SAP reply you sent, every one of these descriptions is `" "` (a single space), and PROCESS_GROUP is `0`. So the screen is showing exactly what SAP returns: empty description boxes and Process Group 0. The app can't show text that SAP doesn't send. The SAP side (the ABAP that builds ORG_DATA) needs to fill these descriptions, for example the company name from T001 for BUKRS_DESC.

## What I'll do
- Add a check that, as soon as SAP sends real text (e.g. BUKRS_DESC "Rashtriya…"), it appears beside Company Code, Controlling Area, Responsible CCtr, Profit Center, Object Class and Main Plant on Display and Change.
- Show Process Group blank instead of "0" when SAP sends 0 (display only).
- Nothing sent to SAP changes; no other fields touched.

## Technical details
- New test `src/test/workOrderOrgDescriptions.test.ts` using the Organization slots in `workOrderPresentation.ts` with a sample ORG_DATA containing filled `*_DESC` values.
- Process Group: treat an all-zero value as blank in the Organization slot render (display only).
