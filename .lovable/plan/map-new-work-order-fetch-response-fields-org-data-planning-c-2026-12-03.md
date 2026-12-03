# Map new Work Order Fetch response fields (ORG_DATA, PLANNING, CONTROL_DATA)

The Work Order Fetch reply (`/dam/workorder/order`, GET) now returns three new sections. Their values will show in the existing Work Order Change/Display tabs, using your descriptions as labels. Nothing that already exists gets removed or renamed.

## Where each field appears

**Additional Data tab, Organization section**
- BUKRS Company Code, KOKRS Controlling Area, RESPCCTR Responsible Cost Center, PRCTR Profit Center, OBJECTCLASS Object Class / Costing Scope, PROCESS_GROUP Process Group, MAIN_PLANT Maintenance Plant (new row)

**Planning tab, Task Lists / Maintenance Plan sections**
- TASK_LISTGRP Task List Group, GROUP_COUNTER Group Counter, TASK_LIST_TYPE Task List Type, LAST_ORD Order Reference

**Control tab, Administrative data and Parameters sections**
- ENTERED_BY Created By, ENTER_DATE Created On, CHANGED_BY Changed By, CHANGE_DATE Changed On
- ORDPLANID Order Planning ID, CSTG_SHEET Costing Sheet, OVERHEAD_KEY Overhead Key, CSTGVAPPLN Planned Costing Variant, CSTGVARACT Actual Costing Variant, PRIOTYPE Priority Type, NETWORK_PROFILE Network Profile

Blank SAP dates (0000-00-00) show as empty.

## What stays unchanged
- All existing fields, labels, aliases and response mappings (new keys are only appended as extra aliases).
- Work Order Create/Change request payloads: the new keys are display-only and never sent to SAP.
- Operations, Components, Objects, Costs and all actions.

## Technical details
- `workOrderPresentation.ts`: append new keys to the existing slot alias lists (e.g. Entered By `['ERNAM','ENTERED_BY']`, Responsible CCtr `['KOSTV','RESPCCTR']`, Task List Type `['PLNTY','TASK_LIST_TYPE']`); add slots only for keys with no existing slot (MAIN_PLANT, ORDPLANID, CSTGVAPPLN, CSTGVARACT, NETWORK_PROFILE).
- Live-value lookup: read nested `ORG_DATA`, `PLANNING`, `CONTROL_DATA` objects as a fallback after the top-level keys, so top-level values (e.g. BUKRS) keep priority.
- Add `sapFieldLabels.ts` entries for the new keys using the provided descriptions.
- Add a test using the uploaded sample reply asserting e.g. KOKRS=1000, CSTG_SHEET=Z001, NETWORK_PROFILE=RSPL resolve, and that the Change payload has none of the new keys.
