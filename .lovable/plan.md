# Fix "Creation is unconfirmed" on Create Notification

## What the message means
The app sent the Create request and SAP replied, but the reply did not contain a notification number the app recognises. The app only shows success when SAP gives an exact number, so it stopped and kept your values. A notification **may already exist in SAP**, so check IW29 for "PUMP TEST" before saving again.

## Likely cause (not yet confirmed)
The app only reads the number from:
- a `NOTIFICATION_NUMBER` field, or
- a message like "Notification 1000123 created successfully", together with `STATUS: TRUE` or `NUMBER: 200`.

If SAP now replies with the number under another name (for example `QMNUM`), uses different wording ("saved", "generated"), returns `STATUS: "S"`, or replies with an error/empty body, the app shows this message. I could not see SAP's actual reply.

## Steps
1. Read SAP's real reply: from "SAP response details" on the screen, or by sending one test Create from API Settings (only with your go-ahead, since it creates a real notification).
2. If SAP rejected it: show SAP's own error text and fix the field it complains about.
3. If SAP succeeded with a different reply shape: teach the app to read that number (e.g. `QMNUM` alias, `STATUS: S`, other success wording), only reading SAP's reply, never changing what is sent.
4. Keep the rules: success only with an exact number from SAP, no automatic resend.
5. Add a check using SAP's real reply.

## Technical details
- File: `src/lib/sapNotificationCreate.ts`, `getSapCreateNotificationBusinessResult` (`idOf`, `successes`). Response aliases only; request payload untouched.
- Test: extend existing Create result tests with the captured reply.
