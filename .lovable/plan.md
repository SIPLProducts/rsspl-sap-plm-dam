# Work Order Description not reaching SAP on the live site

## What I found
- I opened order 210000000295 in the preview, typed "TEIWE 12345" in Description and pressed Save (SAP was blocked, so nothing was changed).
- The request the preview sends is the same as your working Postman body, with `"text": "TEIWE 12345"`. Every other value matches Postman.
- Your screenshot is from the live site (rsspldam.siplproducts.com). The fix that sends typed edits to SAP is only in the preview, so the live site still sends the old Description.

## Plan
1. No code change needed: publish the app so the live site gets the fix.
2. After publishing, open order 210000000295 in Edit, change Description, press Save, then check in Display or Postman.
3. If it still doesn't update after publishing, I'll get the request the live site sends from the middleware log and compare it with Postman.
