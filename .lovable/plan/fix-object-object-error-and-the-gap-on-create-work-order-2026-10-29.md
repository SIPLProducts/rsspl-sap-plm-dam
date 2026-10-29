# Fix "[object Object]" error and the gap on Create Work Order

## What's happening
1. **"[object Object]" popup on Save** — when SAP (or the connection server) replies without the usual message rows (for example an error object like `{ "error": "..." }` or `{ "message": "..." }`), the Create Work Order result reader turns the whole reply object into text, which shows as "[object Object]". The real error from SAP is hidden.
2. **Large empty space above the Operations table** — this was fixed in the last change, but the screenshot is from the published site, which doesn't have that fix yet. It appears after publishing.

## Fix (isolated)
In the Create Work Order result reader (`getSapCreateWorkOrderBusinessResult` in `src/lib/sapWorkOrderCreate.ts`), when the reply is an object with no message rows, read a readable message from common fields (`MSGTXT`, `message`, `error`, `error.message`, `details`, `MESSAGE`); if none exist, show the reply as compact text (shortened). Never show "[object Object]".
- Apply the same safe fallback in the Change Work Order reader (`sapWorkOrderChange.ts`) if it uses the same pattern.
- Success rules, payloads and SAP calls stay exactly as they are.

## Check
Add a small test: an error reply `{ error: "Invalid or missing x-proxy-secret" }` produces that text, not "[object Object]". Run work-order tests.

## After the fix
Publish, then Save again — the popup will show SAP's actual reason, which tells us what to correct (often settings or a required field).
