# Fix saving several Plant-wise Roles (Create User, Edit User, Header)

## What I found so far
- The code that builds the Create and Edit requests already turns every plant-role pair into `plants: [{werks}...]` and `roles: [{werks, role}...]`, the same shape as your sample. It is sent to SAP unchanged.
- So the exact point where the second plant or role is lost is **not confirmed yet**. Your Edit sample has only plant 3703 / USER, which suggests one of these:
  1. The form keeps only one pair when you pick roles. For example, the Edit form may start from the old pair and drop the new one, or selecting a role on a second plant may replace the first.
  2. The request does carry both pairs, but the role name sent doesn't match SAP's code, so SAP keeps only one.
  3. SAP saves both, but the user list or the login reply reads back only the first plant. Edit User and the Header would then show one.

## Steps
1. **Reproduce without writing to SAP.** Open Create User and Edit User in the preview. Pick 2 plants with a different role each, then press Save. I'll capture the request the app is about to send and block it, so nothing changes in SAP. I'll compare it with your sample.
2. **Fix the confirmed cause:**
   - Form issue: every picked plant-role pair stays in the form, and Edit starts from all the pairs SAP returned.
   - Request issue: each role is sent by its SAP code, one `roles` entry per plant-role pair, with each plant listed once in `plants`.
   - Read-back issue: the user list combines all of a user's rows into all their plant-role pairs. The Header uses every plant and role from the login reply.
3. **After Save:** the Users list reloads from SAP, and Edit User shows every saved pair. The Header shows them after you sign in again, because it reads the login reply.
4. Add tests with your two-plant example (3210/ADMIN + 3703/USER) for Create, Edit, Display read-back and Header pairs.

Validations stay the same: every selected plant needs a role, passwords must match, and other required fields still apply. Nothing else in User Management changes.

## Open point
If the app sends both pairs but SAP still saves only one, the fix is on the SAP side. I'll show you the exact request that was sent so your SAP team can check it.
