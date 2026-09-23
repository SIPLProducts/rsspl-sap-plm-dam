# Integrate Display Class Master API

## Scope
- Replace only the sample rows on the Class Management screen with live SAP Class Master results.
- Keep the existing page styling, Create Class action, routes, permissions, and unrelated planning features unchanged.
- Add Class Number and Class Type search fields, as selected, with a Search action that sends the entered values to SAP.

## SAP integration
- Add a focused Class Master display helper using the active global API Settings, SAP System, and Middleware configuration.
- Call `PUT /dam/class/class?sap-client=300` with:
  ```json
  {
    "klasse_d": "<entered class number>",
    "klassenart": "<entered class type>"
  }
  ```
- Preserve the configured endpoint, credentials, proxy, and active SAP environment inheritance; no host or credentials will be hardcoded in the screen.
- Parse a direct object response as supplied, while tolerating common SAP array/wrapper response shapes and surfacing the exact SAP or middleware error when a request fails.

## Dynamic results
- Build the main result columns from every top-level field returned by SAP, preserving response order and retaining empty strings, zeroes, and future unknown fields.
- Show clear descriptions for the known fields: Class Number, Class Type, Class Status, Class Group, Valid From, Valid To, and Description. Prefer descriptions configured in API Settings, with readable generated labels for future fields.
- Render the nested `CHAR` records as expandable characteristic details, with columns generated dynamically from every returned characteristic field; label `NAME_CHAR` as Characteristic Name and generate readable labels for unknown fields.
- Add loading, empty, error, retry, and refresh states consistent with the existing SAP display screens.

## API Settings
- Register the Class Master Display definition in the built-in global API Settings seed so remixed or newly initialized environments receive the same PUT endpoint, request template, response preview, and field descriptions.
- Reconcile the existing active backend configuration with the supplied contract without changing any unrelated API entries.

## Verification
- Add focused tests for the exact request payload, direct and wrapped response parsing, dynamic top-level and nested columns, label resolution, empty/zero preservation, and malformed responses.
- Verify in the running Class Management screen that searching `ZUP3` / `002` shows all returned class fields and both characteristics, while Create Class and other screens remain unchanged.
