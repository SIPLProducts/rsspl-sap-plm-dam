# Remove the notification number from the Edit screen title

## What changes

The Edit Notification screen title currently reads **Edit Notification #160000001205**.
After this change it reads simply **Edit Notification**.

The number stays everywhere else it appears today:

- the **Notification** box in the summary header (the read-only field beside the label)
- the browser address
- every message, confirmation and popup that quotes the number

Nothing about saving, the tabs, the actions (Release, Complete, Put in process), the
lookups, or the values sent to SAP changes.

## How it is done

- In `src/pages/CreateNotification.tsx`, the title line renders
  `Edit Notification #${editNotifNumber}` in edit mode. Drop the `#${editNotifNumber}`
  part so the edit-mode title is `Edit Notification`. The Create-mode title
  (`Create Notification`) is untouched.
- `editNotifNumber` keeps every other use (loading the record, verifying the save,
  running actions), so no logic is removed — only its appearance in the heading.
- Add a small check in the notification screen tests that the edit heading shows
  "Edit Notification" and no longer carries the number, so the number cannot creep back
  into the title.

## Technical details

- Single presentation-only edit; no request payload, endpoint, or CSRF behaviour changes.
- No other file prints that heading, and no existing test asserts on the heading text,
  so nothing else needs updating.
- Verified afterwards with the notification screen tests plus a browser check of an open
  notification to confirm the title reads "Edit Notification" while the Notification box
  still shows the number.
