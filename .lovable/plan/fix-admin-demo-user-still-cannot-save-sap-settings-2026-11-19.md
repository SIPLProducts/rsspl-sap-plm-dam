# Fix: Admin demo user still cannot save SAP settings

## What is happening
- The screenshots are from the live site (rsspldam.siplproducts.com). The Admin sign-in fix exists in the editor preview, but the live site has not been published with it yet, so its Admin demo button still logs in without the real admin account. The backend shows no sign-in requests from the live site.
- There is a second cause even after publishing: anyone who clicked Admin before the fix stays in an old demo login with no real admin account behind it. Saving is refused until they log out and click Admin again.
- If the admin sign-in fails during login, the app shows a brief warning and continues anyway. Saving then fails later with this same message.

## Fix
1. **Restore admin access automatically.** When someone is using the Admin demo role without the real admin account behind it, the app quietly signs that account in. This happens on page load and again just before any save in API Settings, SAP Systems or Middleware. Users who logged in earlier will not have to log out.
2. **Retry once on save.** If a save is refused because admin access is missing, the app restores admin access and retries that same save once. If it still fails, the message says so plainly.
3. **Publish.** After the change, the live site needs to be published so rsspldam.siplproducts.com gets the fix.

## Not changed
API configurations, payloads, validations, other demo roles' access, menus, page access and SAP behaviour stay the same. Only the Admin demo role gets admin saving, as before.

## Technical details
- Add `ensureDemoAdminSession()` in a new `src/lib/demoAdminSession.ts`. When `demo_session === '1'`, `getCurrentRole() === 'ADMIN'` and `supabase.auth.getSession()` has no session, it invokes `demo-admin-session` and calls `setSession`. Concurrent callers share one in-flight promise.
- Call it from `AuthGate` on mount and from `Login.handleDemoLogin`, replacing the inline code.
- In the save functions in `src/lib/sapConfig.ts` (configs, systems, middleware), call `ensureDemoAdminSession()` before the write. On error code `42501`, ensure the session again and retry once.
- Verify with Playwright in the preview: click Admin, save Middleware Configuration, then confirm the row updated in the database. Also test the stale case: set `demo_session=1` with no session, reload, and save.
