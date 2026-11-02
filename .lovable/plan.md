Remove the Credentials tab from the API edit screen in API Settings.

- Remove the "Credentials" tab button and its Username/Password panel in `src/pages/SapIntegration.tsx`.
- Saved usernames/passwords stay as they are; APIs keep using the active SAP System credentials, so no connection behavior changes.
- Other tabs (API Details, Request, Response, Settings, Test API) stay unchanged.
