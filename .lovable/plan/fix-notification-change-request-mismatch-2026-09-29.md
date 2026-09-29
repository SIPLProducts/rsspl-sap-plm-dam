# Fix Notification Change request mismatch

## Goal
Make Notification Save send the same configured PUT request shape that succeeds in Postman, without hardcoded SAP values or unrelated changes.

## Changes
- Keep the active SAP URL, PUT method, authentication, middleware, CSRF handling, `CHANGE` wrapper, and dynamic response parsing.
- Preserve configured blank fields when the value merely came from the live display response; only send a replacement when the user actually changes that field.
- Continue sending the notification number and all configured payload keys, casing, nested rows, and metadata.
- Add regression coverage for Work Centre and the other configured-blank header fields.

## Verification
- Confirm the outgoing request uses the active SAP URL and a PUT body matching the configured Postman structure.
- Run focused and full tests, type checks, build validation, and a browser Save flow with the SAP call safely intercepted.
