# Fix "SAP returned no data for Work Order 210000000295"

## What your new screenshot shows
The API Settings test for "Work Order Ftech" reaches SAP and gets **200 with "Data is not available"**. So the problem is not the Edit screen — SAP itself answers differently to the app than to Postman for the same body `{"order":"210000000295"}`.

The app's message "SAP returned no data" is simply SAP's "Data is not available" reply, reworded.

## Differences between the app's request and Postman (confirmed in the code)
1. The app adds an extra header `X-CSRF-Token: Fetch` on every GET. Postman doesn't. Some SAP handlers switch to "token fetch" mode and skip reading the body, so the order number is ignored.
2. The app logs in with the user/password saved in API Settings (Credentials tab / SAP System). Postman may use a different SAP user; a user without authorization for that order gets "Data is not available".
3. Postman sends 2 SAP session cookies; the app sends none (not normally required for a read).

## Steps
1. Stop sending `X-CSRF-Token: Fetch` on read-only GET lookups that carry a body (Work Order Ftech and similar detail reads). Write actions keep fetching their token exactly as today.
2. Show SAP's actual reply text (e.g. "Data is not available") in the Edit/Display error instead of the generic "no data" message, so it's clear the answer came from SAP.
3. Add a test that the Work Order lookup request has no CSRF header and still sends the `order` body.
4. Retest order 210000000295 from API Settings and the Edit screen in the preview.

## If it still says "Data is not available" after step 1
Then the remaining difference is the SAP login: please compare the username in the Postman Authorization tab with the one in API Settings → Credentials (or the active SAP System). I won't change any saved credentials myself.

## Not changed
Save, Release, Technical/Business Completion, Create and all other Work Order APIs, payloads and the middleware stay as they are.
