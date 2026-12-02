# Remove "Connected To" box from sidebar

The "Connected to" dropdown (SAP ECC 6.0 / S/4HANA / Public Cloud) at the bottom of the left menu is only for show. Nothing else in the app reads its choice, and no SAP calls use it.

## Change
- Take the box out of the sidebar footer.
- Delete its unused code in the same sidebar file.

## Unchanged
- SAP system selection in API Settings, middleware, all SAP calls, the rest of the sidebar and footer.

## Technical details
- `src/components/layout/AppSidebar.tsx`: remove `{!collapsed && <SapBackendSelector />}` plus `SapBackendSelector`, `SAP_BACKENDS`, `SAP_BACKEND_KEY`, and any imports only they use (Select components, hooks if unused).
- The `sap_backend_variant` localStorage key is referenced nowhere else.
