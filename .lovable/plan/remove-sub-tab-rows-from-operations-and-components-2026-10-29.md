## Remove sub-tab rows from Operations and Components

On Create/Edit Work Order:
- **Operations:** remove the row General / Internal / External / Dates / Act. Data / Enhancement.
- **Components:** remove the row Gen. Data / Purch. / List / Graphics / Assy / Material Where-Used / Repl. / Catalog.

The tables stay exactly as they are (same columns, Add/Delete, editing, saving). The other sub-tabs only showed "Not available", so nothing is lost.

### Technical
In `src/pages/CreateWorkOrder.tsx`, delete the sub-tab button rows and the `view !== default` "Not available" branches so the table always renders. Remove the now-unused view state. Leave `OPERATION_SUB_TABS`/`COMPONENT_SUB_TABS` exports untouched if tests reference them.
