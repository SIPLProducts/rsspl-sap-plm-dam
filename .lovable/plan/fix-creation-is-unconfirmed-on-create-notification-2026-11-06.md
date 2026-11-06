# Fix "Creation is unconfirmed" on Create Notification

## What we know (confirmed)
- SAP answered with HTTP 200, but the reply was **empty or not JSON**. The app showed only "[Empty or non-JSON SAP response]" because, for safety, it hides any reply that isn't JSON.
- The app only accepts a creation when SAP's reply includes a notification number (`NOTIFICATION_NUMBER` or "Notification 1100... created successfully"). An empty or plain-text reply can never pass that check. This is the correct safety rule and stays.
- So the error happens because of **what SAP sends back**, not because the screen is broken. The real cause is still unknown: either SAP sent nothing back (it may have rejected or crashed on the request), or it sent a plain-text or HTML reply.
- I can't send the test create from my side. Your SAP connection settings (middleware address, secret, login) are saved only in your browser, so the one test create you approved has to be run from your screen.

## Step 1: Show what SAP actually returned (display-only)
In the red "SAP response details" box, for Create Notification only:
- Say plainly whether the reply was **empty** or **text/HTML**, and give its type and length.
- For a text reply, show the first ~1,000 characters as plain text, with passwords and tokens removed and HTML tags stripped.
- Add a collapsible "Request sent" section that shows the exact data the app sent, with secrets removed.
Nothing about saving, the data sent, checks or other screens changes.

## Step 2: Check the data sent against your Create structure
Write a test that builds the request the way Save does, with a saved API Settings layout that is older or different from the current one, and compare it to your uploaded Create structure. One suspect: Save shapes the data twice, and the second pass may drop fields such as `STRMLFNTIME` or `REVISION` when the saved layout doesn't list them. If the test shows any dropped or renamed field, fix only that, so SAP receives exactly the uploaded structure.

## Step 3: One test create (you, on your screen)
After publishing, create one test notification (for example, description "TEST - delete"). Then open "SAP response details" and send me the reply and the request sent. Your middleware window also prints the SAP reply, because logging is on by default. Then check IW29 to see whether the notification was really created.

## Step 4: Final fix based on that evidence
- **SAP sent text that clearly says "Notification <number> created"**: also read the number from plain text, but only from that explicit message. A plain 200 reply alone still never counts as success.
- **SAP sent nothing and created nothing**: the request is wrong for SAP. Fix the request using the "Request sent" view and your Create structure.
- **SAP sent nothing but did create it in IW29**: the problem is on SAP's side. The SAP service must return its result message, and I'll tell you exactly what's missing. The app won't guess success.

## Not changed
API setups, other screens, validations, Edit/Change saving, and the rule against automatically resending a create.

## Technical details
- `redactNotificationCreateResponse` (src/lib/sapNotificationCreate.ts): return a description of empty vs text replies, plus a redacted, tag-stripped text preview.
- `setCreationResult` in CreateNotification.tsx: also store the redacted final payload; render it in the existing details panel.
- New test in src/test: run `buildSapPayload` → `callCreateNotification`'s `buildCreateNotificationPayload` with a template that lacks STRMLFNTIME/REVISION, and check the keys against CREATE_NOTIFICATION_STRUCTURE.
- If plain-text success is confirmed: add a text branch in `getSapCreateNotificationBusinessResult` that requires `/Notification\s+(\d+).*created successfully/i` and a nonzero number, with tests for accept, reject and empty replies.
