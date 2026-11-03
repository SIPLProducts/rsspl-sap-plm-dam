# Work Order Header cards: show descriptions only

In Create, Edit and Display, remove the SAP key in brackets from the field labels in the Technical Object, Person responsible and Dates cards.

- Technical Object: Functional Location, Functional Location Description, Equipment, Equipment Description
- Person responsible: Planner Group, Planning Plant, Main Work Center, Maintenance Plant, Person Responsible, Notification Number, Maintenance Activity Type
- Dates: Basic Start Date, Basic Finish Date, Priority, Revision

Nothing else changes: same fields, order, values, saving and SAP requests.

## Technical details
- Label text only in `sap-reference`, `sap-person`, `sap-dates` slots in `src/components/work-orders/workOrderPresentation.ts`; aliases untouched.
- Run Work Order tests.
