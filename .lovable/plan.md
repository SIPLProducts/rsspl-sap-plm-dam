# Notification Change/Display: add a Dates tab after Items

## What you'll see
- On Notification **Change** and **Display**, a new **Dates** tab sits right after Items. **Create** keeps only General Information, Malfunction Data and Items.
- The Dates tab follows the SAP layout you shared:
  - **Reported by**: Reported By, Notification Date + Time
  - **Start/End Dates**: Malfunction Start date/time, Malfunction End date/time, Required Start date/time, Required End date/time
  - **Completion Dates**: Completion Date/Time, Reference Date/Time, Tech. Inspection by, Tech. Inspection on
- The boxes are the same ones already used elsewhere on the screen, so a value changed in one place shows in both, and Save sends exactly what it sends today. Display mode keeps them read-only.
- Completion, Reference and Tech. Inspection values come from the SAP reply. They are read-only, and blank when SAP doesn't return them. Nothing new is added to the request sent to SAP.

## Technical details
- `src/components/shared/NotificationWorkspace.tsx`: add an optional `datesTab?: ReactNode` prop. When it's set, add a "Dates" trigger and its content after Items. `tabs` stays unchanged for Create.
- `src/pages/CreateNotification.tsx`: pass `datesTab` only when `isEditMode`. Build it from the existing `workspaceFields` nodes (reportedBy, notificationDate/Time, malfunctionStart*, requiredStart/End) plus malfunction-end dynamic fields. Completion/reference/inspection values are read-only and come from the live SAP row (`QMDAB/QMZAB`, `REFDATE/REFTIME`, inspection keys when present) via the existing `liveSapValue`.
- No changes to payload builders, templates or API configs. Run the existing NotificationWorkspace tests, then check in the browser that Change/Display show Dates and Create doesn't.
