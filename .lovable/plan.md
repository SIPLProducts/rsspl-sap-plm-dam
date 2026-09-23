# Integrate Create Class Master API

## Scope
- Replace the mock Save action on **Create Class** with the live SAP Class Master create call.
- Keep the existing Class Management display/search flow, routes, permissions, styling, and unrelated planning features unchanged.
- Preserve the current class fields and add editable characteristic rows so the `char` array can contain one or more `NAME_CHAR` entries.

## Create Class form
- Bind Class Number, Class Type, Status, Class Group, Valid From, Valid To, Description, and characteristics to form state.
- Apply the uploaded field descriptions exactly: **Class number** (`KLASSE_D`), **Class type** (`KLASSENART`), **Class status** (`KLSTATUS`), **Class group** (`KLASSENGR`), **VALID FROM** (`VALID_FROM`), **VALID TO** (`VALID_TO`), **Description** (`DESC`), and **Characteristics** (`NAME_CHAR`).
- Send the exact POST structure and casing supplied:
  ```json
  {
    "KLASSE_D": "...",
    "KLASSENART": "...",
    "KLSTATUS": "...",
    "KLASSENGR": "...",
    "VALID_FROM": "...",
    "VALID_TO": "...",
    "DESC": "...",
    "char": [{ "NAME_CHAR": "..." }]
  }
  ```
- Validate the required class identifiers, disable duplicate submissions while saving, and keep Cancel behavior unchanged.

## SAP integration and response handling
- Add a focused Create Class Master helper that resolves the active API, SAP System, and Middleware settings through the existing global configuration flow.
- Call `POST /dam/class/class?sap-client=300`; the SAP host, credentials, and proxy settings remain inherited rather than hardcoded in the screen.
- Parse direct and wrapped response arrays without assuming a fixed row count.
- Display every response field dynamically in a result table, preserving SAP response order and values, with labels such as **Message Text**, **Message Number**, and **Status**; unknown future fields receive readable generated labels rather than being skipped. The uploaded descriptions will label the request form and API Settings mappings.
- Treat transport failures separately from SAP business messages. A response containing messages such as “already created,” error/failure wording, or a non-success message number will remain visible and will not be reported as a successful creation.
- On confirmed success, show the SAP message and retain the response table; do not discard SAP details through an immediate redirect.

## API Settings
- Add the Create Class Master contract to the built-in API Settings seed for remixed/new environments.
- Reconcile the existing active **Create Class Master** backend entry with the supplied endpoint, POST method, payload template, response preview, and request field descriptions instead of creating a duplicate.
- Leave the existing **Class Master Display** PUT configuration and all unrelated API entries unchanged.

## Technical details
- Add a dedicated create helper and focused tests for exact payload casing/order, multiple characteristics, empty values, dynamic response columns/labels, the supplied “already created” response, successful responses, malformed JSON, and transport errors.
- Update only the Create Class section of the shared planning page and the Class Master API seed/configuration definitions.

## Verification
- Verify the Create Class screen submits the entered payload through the configured middleware.
- Verify all rows and fields from the supplied two-row response are displayed with readable labels.
- Confirm the existing Class Management search/display screen and Create Class navigation remain intact.
