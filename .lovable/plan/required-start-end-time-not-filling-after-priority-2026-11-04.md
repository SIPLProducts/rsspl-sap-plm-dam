# Required Start/End Time not filling after Priority

## What the screenshots show
- The screenshot is from the live site (rsspldam.siplproducts.com). Its time boxes are labelled "Required Start Time" / "Required End Time".
- The fixed version in the editor labels them "Required Start Time (DESSTTIME)" / "Required End Time (DESENDTM)". So the live site is still running the old version, from before the fix.
- SAP's reply in API Settings is correct (13:07:46 / 21:07:46). It took about 20 seconds.

## Steps
1. Publish the latest version so the live site gets the fix. No code changes.
2. After publishing, check on the live site: open Create Notification, pick a Notification Type first (the Priority lookup only runs once a type is filled in), then pick a Priority. Wait up to about 20 seconds for SAP to reply.
3. If the times are still empty after that, check the preview's network log for the Priority request and see whether it timed out or came back without the time fields. Fix only what that check shows.

## Not changing
Payloads, API settings, validations and saving all stay the same.
