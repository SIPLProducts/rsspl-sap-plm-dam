# Separate Notification Release and Reset Deletion Flag APIs

## What is happening
The Reset Deletion Flag popup lists two APIs: "Reset deletion Flag for Notification" and "Notification Release". The app picks Reset candidates by the `ACTION` inside each card's saved Request Body. So the saved "Notification Release" card must have `ACTION: "RESET_DELETE_FLAG"` in its body. That looks like a copied body. Because of it, Release can't be found by its own action (`PUT_IN_PROCESS`), and Reset sees two candidates.

## Fix
1. **Reset Deletion Flag picks only its own card.** Leave out any card whose name says Release (or Postpone, Complete, Set Deletion) from the Reset candidates, even if its body has the wrong action. The real Reset card is then chosen automatically and the popup no longer offers "Notification Release".
2. **Release picks only its own card.** Likewise, leave Reset/Set Deletion/Postpone/Complete-named cards out of the Release candidates.
3. **API Settings warning and one-click correction.** If a card's name and the `ACTION` in its body don't match (for example "Notification Release" with `RESET_DELETE_FLAG`), API Settings shows a notice on that card with a "Use Release payload" button. The button sets the body to `{ "ACTION": "PUT_IN_PROCESS", "QMNUM": "" }` (or `{ "ACTION": "RESET_DELETE_FLAG", "QMNUM": "" }` for Reset). Nothing changes until you click it and save. Address, method, system and other cards stay as they are.
4. **Payloads stay as they are now:** Release sends `ACTION: PUT_IN_PROCESS` + 12-digit QMNUM. Reset sends `ACTION: RESET_DELETE_FLAG` + 12-digit QMNUM. The security token step and the rule that success shows only when SAP confirms it also stay.

## Not changed
Other actions, other APIs, Create/Save, validations, and success rules.

## Technical details
- `sapNotificationResetDeletionFlag.ts` `selectNotificationResetDeletionFlagConfig`: drop matches whose name matches `/release|postpone|complet|set\s*delet/i` but not `/reset/i`.
- `sapNotificationReleaseConfig.ts` `getNotificationReleaseConfigs('PUT_IN_PROCESS')`: drop matches whose name matches `/reset|delet|postpone|complet/i`.
- API Settings card editor: add a mismatch detector (name keyword ↔ ACTION) plus a restore button that only edits the draft body.
- Tests: the Reset selector ignores a misconfigured "Notification Release" card, and Release selection ignores a Reset-named card.
