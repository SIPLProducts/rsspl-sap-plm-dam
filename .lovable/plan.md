# Notification Change API Integration

## Goal
Integrate the configured Notification PUT API into the existing edit screen so updates send the complete uploaded `CHANGE` payload and handle SAP’s response dynamically, without changing unrelated behavior or layout.

## Plan
1. **Make the PUT payload configuration-driven**
   - Start from the active Change Notification API body template.
   - Overlay the current edit-screen values case-insensitively while preserving the configured uppercase key names, `CHANGE` wrapper, array row metadata, and fields not directly edited.
   - Keep `QMNUM` from the selected live notification and preserve SAP date/time formatting.

2. **Support the complete request contract**
   - Map all supplied header fields, including `DOWNTIME`, `DESSTTIME`, `DESENDTM`, `ENDMLFNDATE`, `STRMLFNTIME`, and `ENDMLFNTIME`.
   - Include all configured `ITEMS`, `CAUSE`, `TASK`, and `ACTIVITY` rows without dropping fields.
   - Load existing live SAP values into the same fields and tables when editing.

3. **Align the active API configuration**
   - Retain only the uploaded `{ "CHANGE": { ... } }` request shape in the active PUT template, removing unrelated response/display keys currently stored beside `CHANGE`.
   - Keep the configured URL, PUT method, inherited authentication, headers, middleware settings, and response example.

4. **Handle SAP results dynamically**
   - Read `MSGTXT`, `NUMBER`, and `STATUS` from the returned response rows.
   - Treat SAP business failures as errors and preserve the existing success notification, navigation, and GET verification behavior.

5. **Regression coverage and verification**
   - Add focused tests proving every configured header and nested array field survives the update payload with exact key casing.
   - Verify the edit screen sends PUT to the configured endpoint, includes the selected notification number, and handles the supplied success response.
   - Run type checks, tests, build validation, and a browser edit-flow check.

## Technical details
- The existing change helper currently rebuilds a smaller lowercase payload and only retains `items`; it will be replaced with recursive template overlay behavior.
- The edit screen currently renders dynamic extra fields and nested sections from the Create configuration; edit mode will use the active Change configuration instead while preserving the existing visual structure.
