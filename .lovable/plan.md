# Editable sort numbers in Notification Tasks and Activities

## What changes
- **Tasks tab:** the Task Sort Number box becomes editable (today it is greyed and only shows the row position).
- **Activities tab:** the Item Sort Number box becomes editable the same way.
- Each box shows the real number SAP returned for that row (e.g. 0001 shown as typed by SAP); rows you add start with the next number pre-filled, and you can change it.
- Applies to Create and Change. Display stays read-only.
- Causes tab and the Object/Damage Parts item numbers are unchanged.

## How the value reaches SAP
- The typed value is stored on the row itself, so the existing Create and Change payload builders send it unchanged as TASK_SORT_NO / ITEM_SORT_NO (still padded to 4 digits as today).
- Blank boxes keep today's behavior: the next free number is filled in automatically before sending.
- Digits only, max 4 characters, so the existing padding never breaks.

## Safeguards kept
- Task Release/Complete selection still uses the saved Task Sort Number; editing a task number marks tasks as unsaved, which already blocks task actions until you Save.
- The existing "same Task Sort Number for more than one task" warning still applies.

## Technical details
- `CreateNotification.tsx` `renderArraySection`: for TASK and ACTIVITY, replace the read-only serial `<Input value={displayIndex+1} readOnly>` with an input bound to `row[matchingRowKey(row, serialKey)]` (placeholder = display position), `onChange` updating that row via `setRows`, sanitized to `\d{0,4}`, `readOnly` in Display mode. CAUSE keeps current behavior.
- No changes to `sapNotificationCreate.ts` / `sapNotificationChange.ts` (they already read these keys from rows).
- Add a small test confirming an edited TASK_SORT_NO and activity ITEM_SORT_NO appear in the Change and Create projections.
