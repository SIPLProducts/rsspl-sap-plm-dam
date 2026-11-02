## What I found

I sent the same Work Order 210000000295 lookup through your running middleware (read-only, nothing changed in SAP):
- It reaches SAP and SAP answers 200, using the same user and password as Postman (SARVIINFO4, client 300).
- SAP still answers "Data is not available", even when the order is sent in the exact Postman format.

So the app's settings, login and payload are correct. The difference is between the middleware on your PC and SAP: SAP is not seeing the `{"order": ...}` body. The middleware code in the project does forward GET bodies, so the copy running on your PC is most likely an older version that drops them. I can't see its logs from here, so this cause is likely but unconfirmed.

## Plan

1. Package the current middleware (already forwards GET bodies, no other changes) as a download for you.
2. Add one diagnostic log line in the middleware that prints whether a GET body was forwarded and its size (no credentials), so the next run shows it clearly.
3. You replace the middleware folder on your PC, restart it, and retry Work Order 210000000295 in Edit/Display.
4. I re-run the same read-only check through your tunnel to confirm SAP now returns the order.

No change to app screens, API payloads, settings or business logic.

## If it still fails after restart
Share the middleware console lines for that request ("SAP REQUEST PAYLOAD"), and I'll compare them with Postman's headers line by line.
