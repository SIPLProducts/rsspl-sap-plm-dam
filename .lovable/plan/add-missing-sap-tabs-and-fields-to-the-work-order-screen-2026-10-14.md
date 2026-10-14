# Add missing SAP tabs and fields to the Work Order screen

Your document lists SAP fields that are not in your Work Order settings. Each one will appear in its SAP spot as a locked box. If your settings or SAP's reply include a field, that box shows the real value and can be edited as usual. Otherwise it stays empty and locked. Nothing new is sent to SAP.

## What appears where (from your document)
- **HeaderData**: Person responsible (PlannerGrp, Mn.wk.ctr, Person respons., Notification, Costs + currency, PMActType). Dates (Bsc start, Basic fin., Priority, Revision). Reference object (Func. Loc., Equipment, Assembly, with descriptions). Malfunction data (Malf. Start, Malf. End, Breakdown, Breakdown dur. + unit). First operation (Operation, WkCtr/Plnt, Work durtn, Number, Oprtn dur., Calc. key, Ctrl key, Person no.).
- **Costs**: a cost table with Value category, Estimated, Planned and Actual costs, and Currency. Also an Estimated costs field and a key-figures table (Services, Internal material, Other costs). These only show values SAP actually returns. When there are none, you see "The order has no costs".
- **Partner**: a partner table with Function, Partner and Name, read-only.
- **Objects**: an Object List table with Sort, Serial No., Material, Material description, Equipment, Object description, Functional loc., FuncLoc description, Notification, Description and Assembly. It is filled from live SAP rows when they exist.
- **Additional Data**: Organization (Company Code, Controlling Area, Responsible CCtr, Profit Center, Object Class, Processing group, WBS Element, Project Definition, Subnetwork/Operation, Ref. Element PM/PS). Component Maintenance Cockpit Control (Order Code, Priority, Prio. manually changed).
- **Location**: Location data (MaintPlant, Location, Room, Plant Section, Work center, ABC Indicator, Sort Field). Account assignment (Company Code, Asset, Business Area, Cost Center, CO Area, WBS Element).
- **Planning**: Generating Maintenance Plan (Maintenance Plan, Previous Call, Call Number, Last order, MaintItem, Completion Date). Task Lists (Task List Type, Group, Group Counter).
- **Control**: Administrative data (Created by/on, Changed by/on, Costing sheet, Overhead key, Status profile).

No sample values are shown. In SAP these show values like 3116, 1000 and INR, but the app never makes them up.

## Unchanged
Existing fields, the Operations and Components tables, Add/Remove rows, Save, and the Create and Change requests to SAP stay the same. The Work Orders list stays the same too.

## Technical details
- `workOrderPresentation.ts`: add a static SAP layout catalog listing, for each section, its label and the SAP key aliases (e.g. INGPR, VAPLZ, QMNUM, USER4/WAERS, ILART, GSTRP, GLTRP, PRIOK, REVNR, TPLNR, EQUNR, BAUTL, AUSVN/AUZTV, AUSBS/AUZTB, MSAUS, AUSZT/MAUEH, BUKRS, KOKRS, KOSTV, PRCTR, SCOPE, PSPEL, PSPID, SWERK, STORT, MSGRP, BEBER, ARBPL, ABCKZ, EQFNR, ANLNR, GSBER, KOSTL, WARPL, ABNUM, WAPOS, PLNTY, PLNNR, PLNAL, ERNAM, ERDAT, AENAM, AEDAT, KALSM, ZSCHL, STSMA). These are display aliases only and never become request keys.
- Each catalog slot uses the matching configured field when there is one, which keeps the current editable binding. Otherwise it reads the value read-only from the live order row, or shows a blank locked input. Configured fields that match no slot still render in the existing "Additional Header Data" group.
- Costs, Partner and Objects tables come from arrays in the live GET row (cost, partner and object-list alias keys). When there are none, an empty state is shown.
- `CreateWorkOrder.tsx` renders slots through one helper. Placeholder inputs are `readOnly` and stay out of form state.
- Tests check that every catalog slot renders, that placeholders are read-only and blank, that configured fields stay editable in their SAP slot, that the POST/PUT bodies are byte-identical to before, and that live array rows render. Browser check at 1280, 989 and 390.
- Update the Work Order memory and roadmap.
