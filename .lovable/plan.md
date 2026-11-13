# Restore the previous login page

Bring back the login page as it was just before the dark teal redesign (version from 6 Nov, which already used the new Pulse logo).

## What returns
- The earlier industrial-themed layout, animations and image carousel.
- Demo role choice on sign-in (instead of everyone signing in as Admin).
- Previous Forgot Password / link behavior.

## What stays the same
- New Pulse logo and icons elsewhere in the app.
- All other screens, SAP connections and settings.

## Technical details
- Replace `src/pages/Login.tsx` with its content from commit `1c4fc3b` (last version before the redesign commit `7804f45`).
- Check that any assets/imports it references still exist; restore only those if missing.
- Verify the page renders in the preview with no build errors.
