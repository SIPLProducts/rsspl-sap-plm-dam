# QAS deployment isolation
- Keep this package outside managed Edge Function entrypoints; it must never auto-deploy to Cloud or Production.
- Bundle pinned dependencies and patch only the actual QAS router's jose import; preserve JWT policy, claims validation and isolated Edge Runtime worker dispatch.
- Test fixtures mirror the supplied router's official structure with stubbed logging/memory helpers; never install them in QAS.
- Require the existing QAS main source for staging and preserve Compose/image/environment until the target configuration is reviewed.
- After changing `supabase/functions/sap-login`, raise its `CONTRACT` with `LOGIN_SERVICE_CONTRACT` when the app depends on the change and rebuild `deploy/qas-offline` (`node bundle.mjs`), because self-hosted QAS runs a bundled copy that a `dist` deployment does not replace.
