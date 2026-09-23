# Integrate Change Class Master API

## Goal
Add a live Change Class flow to Class Management using the supplied SAP PUT contract, while preserving the existing class display/search, create flow, permissions, navigation, and styling.

## User flow
1. After a Class Management search, make the **Class Number** in each result row a link.
2. Open a dedicated **Change Class** screen for that class and class type.
3. Load the current values from the existing Class Master Display API so the form is prefilled.
4. Allow edits to class status, class group, validity dates, description, and one or more characteristics.
5. Submit the exact SAP request shape:
   - `PUT /dam/class/class?sap-client=300`
   - lowercase `change` wrapper
   - uppercase class fields and uppercase `CHAR`
   - characteristics as `{ "NAME_CHAR": "..." }` rows
6. Keep the user on the Change Class screen after submission and show the full SAP response dynamically.

## Implementation
- Add a Change Class route and screen, opened through the linked Class Number with the class number and type carried in the URL.
- Reuse the existing display integration to load current class data; show clear loading, load failure, saving, and retry states.
- Add a focused Change Class SAP module that:
  - builds the exact supplied payload without renaming fields or dropping intentionally blank values;
  - resolves the active SAP system, credentials, middleware URL, and secret through the existing global API Settings flow;
  - sends PUT through the existing proxy;
  - accepts direct arrays and the wrapped SAP response formats already supported elsewhere;
  - treats the preliminary `NUMBER: "001"` row as informational and confirms success when the response includes `NUMBER: "200"` or an explicit successful-update message, unless SAP returns an explicit error/failure;
  - keeps transport failures separate from SAP business messages.
- Render every returned response field in encounter order, with **Message Text** for `MSGTXT`, **Message Number** for `NUMBER`, and readable generated labels for any additional fields.
- Support adding and removing characteristic rows while keeping at least one row available.

## API Settings
- Add one active **Change Class Master** entry using the supplied endpoint, PUT method, lowercase `change` root, exact request template, field descriptions, and response preview.
- Reconcile an existing matching Change Class Master setting if present rather than creating a duplicate.
- Leave Class Master Display, Create Class Master, and all unrelated API settings unchanged.

## Verification
- Add tests for exact payload casing and nesting, blank-value preservation, multiple characteristics, direct/wrapped response parsing, dynamic columns and labels, the supplied two-message success response, explicit SAP failures, and invalid JSON.
- Verify the Class Number link opens a prefilled Change Class screen.
- Verify Save sends the exact payload and the returned rows appear under **SAP Response**.
- Run the related Class Master tests and project type validation.
