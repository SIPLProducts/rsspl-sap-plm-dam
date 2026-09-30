# Remove Work Center F4 Selection

## Scope
- On **Create Work Centre**, replace the **Work Center (ARBPL)** selector with a normal text field so users can type the value manually.
- Remove only the ARBPL F4 loading, option state, error/retry message, and selector-specific rendering from this screen.
- Keep ARBPL required validation and send the manually entered value through the existing SAP Create request unchanged.
- Keep the field read-only on **Edit Work Centre**, preserving the current record-loading and Change behavior.
- Leave Plant and Cost Center selectors, every other field, SAP APIs, payload construction, Save/Cancel behavior, and unrelated screens unchanged.

## Validation
- Confirm Create Work Centre accepts a typed ARBPL value and no ARBPL dropdown or F4 request appears.
- Confirm saving still requires ARBPL and Plant and passes the typed ARBPL into the existing Create flow.
- Confirm Edit Work Centre still loads ARBPL from SAP and keeps it read-only.
- Run the relevant Work Centre tests, type checks, preview build, and a browser check of the create screen.

## Technical note
The current screen loads ARBPL options with the shared F4 service only for create mode. The change will remove that screen-specific branch and let the existing generic text input render ARBPL; shared F4 support remains intact for other fields and screens.
